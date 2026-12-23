const crypto = require("node:crypto");
const { onRequest } = require("firebase-functions/v2/https");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { onDocumentUpdated } = require("firebase-functions/v2/firestore");
const { onSchedule } = require("firebase-functions/v2/scheduler");
const admin = require("firebase-admin");
const logger = require("firebase-functions/logger");
const PAYSTACK_SECRET_KEY = () => process.env.PAYSTACK_SECRET_KEY || "";
const PAYSTACK_CALLBACK_URL = () => process.env.PAYSTACK_CALLBACK_URL || "https://life-cafe-life.web.app/payment-result";
if (!admin.apps.length) admin.initializeApp();
const firestore = admin.firestore();

function cleanString(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function isValidVisitDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  const southAfricaToday = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString().slice(0, 10);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= southAfricaToday;
}

function isValidVisitTime(value) {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [hours, minutes] = value.split(":").map(Number);
  return hours <= 23 && minutes <= 59;
}

function phoneIdentity(value) { return String(value || "").replace(/[^0-9]/g, "").slice(0, 15); }
function phoneIdentityHash(value) { return crypto.createHash("sha256").update(phoneIdentity(value)).digest("hex"); }
function hasAuth(request) { return Boolean(request.auth?.uid); }

function randomOrderCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 5 }, () => alphabet[crypto.randomInt(alphabet.length)]).join("");
}

async function saveCafeCustomerProfile(uid, values = {}) {
  if (!uid) return;
  const profileRef = firestore.collection("cafeCustomers").doc(uid);
  const existing = await profileRef.get();
  await profileRef.set({
    uid,
    ...(cleanString(values.name, 120) ? { displayName: cleanString(values.name, 120) } : {}),
    ...(cleanString(values.email, 160) ? { email: cleanString(values.email, 160).toLowerCase() } : {}),
    ...(cleanString(values.phone, 40) ? { phone: cleanString(values.phone, 40), phoneIdentity: phoneIdentity(values.phone) } : {}),
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    ...(!existing.exists ? { createdAt: admin.firestore.FieldValue.serverTimestamp() } : {}),
  }, { merge: true });
}

async function sendWhatsAppNotification(to, text, lastInboundAtMs) {
  const phone = String(to || "").replace(/[^0-9]/g, "");
  const token = process.env.WHATSAPP_ACCESS_TOKEN || "";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || "";
  const windowStart = Number(lastInboundAtMs) || 0;
  if (!token || !phoneNumberId || !phone || !windowStart || Date.now() - windowStart > 24 * 60 * 60 * 1000) return false;
  try {
    const response = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION || "v23.0"}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: phone, type: "text", text: { preview_url: false, body: String(text || "").slice(0, 4000) } }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      logger.error("WhatsApp notification failed", { status: response.status, code: error.error?.code });
      return false;
    }
    return true;
  } catch (error) {
    logger.error("WhatsApp notification request failed", { message: error.message });
    return false;
  }
}

const reelChoicePrices = {
  "Signature Dirty Chai Latte": { "Full Cream": 0, "Oat Milk": 12, "Almond Milk": 12, "Iced Over Ice": 3 },
  "Life Cappuccino": { "Full Cream": 0, "Oat Milk": 12, "Extra Espresso Shot": 10 },
  "Iced Espresso": { "Regular Milk": 0, "Oat Milk": 12, "Almond Milk": 12 },
  "Artisan Flat White": { "Regular Cup": 0, "Double Shot": 10, "Oat Milk": 12 },
  "Life Breakfast": { "Classic Plate": 0, "Add Avocado": 15, "Extra Bacon": 12 },
  "Chicken Quesadilla": { Standard: 0, "Add Fries (120g)": 18, "Extra Cheese": 12 },
  "Double Up Stack Burger": { "Double Beef": 0, "Double Chicken": 0, "Add Jalapeños": 8 },
};

function getAuthoritativePrice(product, selectedOption) {
  let base = Number(product.price);
  const selectedSize = String(selectedOption || '').match(/(?:^|\s*[·;]\s*)Size:\s*([^·;]+)/i)?.[1]?.trim();
  if (selectedSize) {
    const size = (Array.isArray(product.sizes) ? product.sizes : []).find((entry) => String(entry.label || '').toLowerCase() === selectedSize.toLowerCase());
    if (!size) throw new HttpsError("failed-precondition", `The selected size for ${cleanString(product.name, 100)} is no longer available.`);
    base += Number(size.priceDelta) || 0;
  }
  const notes = String(selectedOption || '');
  const groupMatches = [...notes.matchAll(/(?:^|\s*[·;]\s*)Group:\s*([^=·;]+)=([^·;]+)/ig)];
  const configuredGroups = Array.isArray(product.choiceGroups) ? product.choiceGroups : [];
  for (const group of configuredGroups) {
    if (Number(group.minSelections || 0) > 0 && !groupMatches.some((match) => match[1].trim().toLowerCase() === String(group.name || '').toLowerCase())) throw new HttpsError("failed-precondition", `Choose the required ${cleanString(group.name, 80)} options for ${cleanString(product.name, 100)}.`);
  }
  for (const match of groupMatches) {
    const groupName = match[1].trim();
    const selectedLabels = [...new Set(match[2].split(',').map((label) => label.trim()).filter(Boolean))];
    const group = configuredGroups.find((entry) => String(entry.name || '').toLowerCase() === groupName.toLowerCase());
    if (!group) throw new HttpsError("failed-precondition", `The ${groupName} choices for ${cleanString(product.name, 100)} are no longer available.`);
    if (selectedLabels.length < Number(group.minSelections || 0) || selectedLabels.length > Number(group.maxSelections || 1)) throw new HttpsError("failed-precondition", `Choose ${group.minSelections || 0} to ${group.maxSelections || 1} options for ${groupName}.`);
    for (const label of selectedLabels) {
      const choice = (Array.isArray(group.options) ? group.options : []).find((entry) => String(entry.label || '').toLowerCase() === label.toLowerCase());
      if (!choice) throw new HttpsError("failed-precondition", `${label} is no longer available for ${groupName}.`);
      base += Number(choice.priceDelta) || 0;
    }
  }
  const optionText = notes.replace(/(?:^|\s*[·;]\s*)Size:\s*[^·;]+/ig, '').replace(/(?:^|\s*[·;]\s*)Group:\s*[^=·;]+=[^·;]+/ig, '').replace(/^\s*[·;]\s*/, '').replace(/\s*[·;]\s*$/, '').replace(/^Option:\s*/i, '').trim();
  if (!optionText) return base;
  const options = Array.isArray(product.options) ? product.options : [];
  const optionLabel = optionText.replace(/\s*\(\s*\+\s*R\s*\d+(?:\.\d+)?\s*\)\s*$/i, "");
  const normalizedSelection = optionLabel.toLowerCase().replace(/[^a-z0-9]/g, "");
  const catalogOption = normalizedSelection && options.find((option) => String(option).split("(")[0].toLowerCase().replace(/[^a-z0-9]/g, "") === normalizedSelection);
  if (catalogOption) {
    const match = String(catalogOption).match(/\+\s*R\s*(\d+(?:\.\d+)?)/i);
    return base + (match ? Number(match[1]) : 0);
  }
  const reelOptions = reelChoicePrices[cleanString(product.name, 150)];
  if (reelOptions && Object.prototype.hasOwnProperty.call(reelOptions, optionText)) return base + reelOptions[optionText];
  if (Array.isArray(product.flavorNotes) && product.flavorNotes.some((flavor) => String(flavor).toLowerCase() === optionText.toLowerCase())) return base;
  throw new HttpsError("failed-precondition", `The selected option for ${cleanString(product.name, 100)} is no longer available. Remove it and refresh the menu.`);
}

async function reserveInventoryAndCreateOrder(orderRef, items, orderData) {
  const grouped = new Map();
  for (const item of items) {
    const key = `${item.catalog}/${item.id}`;
    const current = grouped.get(key) || { catalog: item.catalog, id: item.id, quantity: 0 };
    current.quantity += Number(item.quantity) || 0;
    grouped.set(key, current);
  }
  const reservations = [...grouped.values()];
  const reservationExpiryMs = 7 * 24 * 60 * 60 * 1000;
  const codeCollection = firestore.collection("orderQueueCodes");
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const queueNumber = randomOrderCode();
    const queueCodeRef = codeCollection.doc(queueNumber);
    try {
      await firestore.runTransaction(async (transaction) => {
        const refs = reservations.map((entry) => ({ entry, ref: firestore.collection(entry.catalog).doc(entry.id) }));
        const [snapshots, codeSnapshot] = await Promise.all([
          Promise.all(refs.map(({ ref }) => transaction.get(ref))),
          transaction.get(queueCodeRef),
        ]);
        if (codeSnapshot.exists && Number(codeSnapshot.data()?.reusableAfterMs || 0) > Date.now()) {
          const collision = new Error("ORDER_QUEUE_CODE_COLLISION");
          collision.code = "ORDER_QUEUE_CODE_COLLISION";
          throw collision;
        }
        const limitedReservations = [];
        refs.forEach(({ entry, ref }, index) => {
          const snapshot = snapshots[index];
          if (!snapshot.exists || snapshot.data().isAvailable !== true) throw new HttpsError("failed-precondition", "One or more items are no longer available. Refresh the menu and try again.");
          const item = snapshot.data();
          if (typeof item.stockQuantity !== "number") return;
          const reservedQuantity = Math.max(0, Number(item.reservedQuantity) || 0);
          const available = Math.max(0, Number(item.stockQuantity) - reservedQuantity);
          if (available < entry.quantity) throw new HttpsError("failed-precondition", `${cleanString(item.name, 100)} has only ${available} available today.`);
          transaction.set(ref, { reservedQuantity: reservedQuantity + entry.quantity }, { merge: true });
          limitedReservations.push(entry);
        });
        const reusableAfterMs = Date.now() + reservationExpiryMs;
        transaction.set(queueCodeRef, { orderId: orderRef.id, reusableAfterMs, createdAt: admin.firestore.FieldValue.serverTimestamp() });
        transaction.set(orderRef, { ...orderData, status: "placed", queueNumber, inventoryReservations: limitedReservations, inventoryReserved: limitedReservations.length > 0 });
      });
      return { queueNumber };
    } catch (error) {
      if (error.code === "ORDER_QUEUE_CODE_COLLISION") continue;
      throw error;
    }
  }
  throw new HttpsError("resource-exhausted", "Could not allocate a unique order code. Please try checkout again.");
}

async function settleOrderInventory(orderRef, consume) {
  await firestore.runTransaction(async (transaction) => {
    const orderSnapshot = await transaction.get(orderRef);
    if (!orderSnapshot.exists) return;
    const order = orderSnapshot.data();
    if (order.inventoryReserved !== true || !Array.isArray(order.inventoryReservations)) {
      if (consume) transaction.set(orderRef, { paymentStatus: "paid", paidAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
      return;
    }
    const reservations = order.inventoryReservations;
    const refs = reservations.map((entry) => ({ entry, ref: firestore.collection(entry.catalog).doc(entry.id) }));
    const snapshots = await Promise.all(refs.map(({ ref }) => transaction.get(ref)));
    refs.forEach(({ entry, ref }, index) => {
      const snapshot = snapshots[index];
      if (!snapshot.exists) return;
      const current = snapshot.data();
      const reservedQuantity = Math.max(0, Number(current.reservedQuantity) || 0);
      const update = { reservedQuantity: Math.max(0, reservedQuantity - Number(entry.quantity || 0)) };
      if (consume && typeof current.stockQuantity === "number") update.stockQuantity = Math.max(0, current.stockQuantity - Number(entry.quantity || 0));
      transaction.set(ref, update, { merge: true });
    });
    transaction.set(orderRef, consume
      ? { paymentStatus: "paid", paidAt: admin.firestore.FieldValue.serverTimestamp(), inventoryReserved: false, inventoryConsumed: true }
      : { inventoryReserved: false, inventoryReservationReleased: true }, { merge: true });
  });
}

exports.createCafeOrderCheckout = onCall({ region: "us-central1", maxInstances: 20 }, async (request) => {
  const data = request.data || {};
  const customerName = cleanString(data.customerName, 120);
  const email = cleanString(data.email, 160).toLowerCase();
  const phone = cleanString(data.phone, 40);
  const notes = cleanString(data.notes, 1000);
  const fulfillment = ["dine-in", "delivery"].includes(data.fulfillment) ? data.fulfillment : "pickup";
  const deliveryAddress = fulfillment === "delivery" ? cleanString(data.deliveryAddress, 500) : "";
  const arrivalDate = cleanString(data.arrivalDate, 10);
  const arrivalTime = cleanString(data.arrivalTime, 5);
  const guests = Math.max(1, Math.min(20, Math.round(Number(data.guests) || 1)));
  if (!customerName || !/^\S+@\S+\.\S+$/.test(email) || phone.length < 5) throw new HttpsError("invalid-argument", "Enter your name, a valid email address, and a WhatsApp or phone number.");
  if (!isValidVisitDate(arrivalDate) || !isValidVisitTime(arrivalTime)) throw new HttpsError("invalid-argument", "Choose a valid future visit date and time.");
  if (fulfillment === "delivery" && deliveryAddress.length < 8) throw new HttpsError("invalid-argument", "Enter a complete delivery address.");
  if (!Array.isArray(data.items) || !data.items.length || data.items.length > 30) throw new HttpsError("invalid-argument", "Your cart is empty or contains too many items.");

  const items = [];
  for (const submitted of data.items) {
    const id = cleanString(submitted?.id, 128);
    const quantity = Math.max(1, Math.min(100, Math.round(Number(submitted?.quantity) || 1)));
    const collectionName = submitted?.catalog === "coffeeDrinks" ? "coffeeDrinks" : "menuItems";
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new HttpsError("invalid-argument", "An item in your cart is invalid.");
    let snap = await firestore.collection(collectionName).doc(id).get();
    if (!snap.exists) {
      const name = cleanString(submitted?.name, 150);
      const byName = await firestore.collection(collectionName).where("name", "==", name).limit(1).get();
      if (!byName.empty) snap = byName.docs[0];
    }
    if (!snap.exists || snap.data().isAvailable !== true) throw new HttpsError("failed-precondition", "One or more items are no longer available. Refresh the menu and try again.");
    const item = snap.data();
    const price = getAuthoritativePrice(item, cleanString(submitted?.specialNotes, 300));
    if (!Number.isFinite(price) || price <= 0) throw new HttpsError("failed-precondition", `${cleanString(item.name, 120)} is not available for online ordering.`);
    const specialNotes = cleanString(submitted.specialNotes, 300);
    const sizeLabel = specialNotes.match(/(?:^|\s*[·;]\s*)Size:\s*([^·;]+)/i)?.[1]?.trim() || "";
    items.push({ id: snap.id, catalog: collectionName, name: cleanString(item.name, 150), price, quantity, ...(sizeLabel ? { sizeLabel } : {}), ...(specialNotes ? { specialNotes } : {}) });
  }
  const total = Math.round(items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100);
  if (total < 100 || total > 50000000) throw new HttpsError("invalid-argument", "The order total is outside the supported payment range.");

  const reference = `life_${crypto.randomUUID()}`;
  const orderRef = firestore.collection("menuOrders").doc();
  const secret = PAYSTACK_SECRET_KEY();
  if (!secret) throw new HttpsError("failed-precondition", "Online payments are being set up. Please contact Life Café to order.");
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, amount: total, currency: "ZAR", reference, callback_url: PAYSTACK_CALLBACK_URL(), metadata: { orderId: orderRef.id, customerName, phone } }),
    signal: AbortSignal.timeout(15000),
  });
  const payment = await response.json().catch(() => ({}));
  if (!response.ok || !payment.status || !payment.data?.authorization_url) {
    logger.error("Paystack initialization failed", { status: response.status, code: payment.code });
    throw new HttpsError("unavailable", "Could not start secure payment. Please try again.");
  }
  const customerUid = request.auth?.uid || "";
  let tableBooking = null;
  try {
    if (fulfillment === "dine-in") tableBooking = await createTableReservationWithWaiter({ name: customerName, email, phone, eventDate: arrivalDate, eventTime: arrivalTime, guests, eventType: "Dine-in Order Reservation", notes: `Table reserved for order ${orderRef.id}. ${notes}`.trim(), menuOrderId: orderRef.id, selectedPlatters: [], status: "pending", source: "website_order", customerUid, ownerType: request.auth?.token.firebase?.sign_in_provider === "anonymous" ? "guest" : customerUid ? "account" : "unlinked_guest", createdAt: admin.firestore.FieldValue.serverTimestamp() });
    const queue = await reserveInventoryAndCreateOrder(orderRef, items, { customerName, email, phone, notes, items, estimatedTotal: total / 100, paymentStatus: "pending", paymentReference: reference, paymentAuthorizationUrl: payment.data.authorization_url, paymentLinkCreatedAtMs: Date.now(), fulfillment, ...(deliveryAddress ? { deliveryAddress } : {}), arrivalDate, arrivalTime, guests, ...(tableBooking ? { tableReservationId: tableBooking.bookingId, tableId: tableBooking.tableId, tableName: tableBooking.tableName, assignedWaiterName: tableBooking.assignedWaiterName } : {}), source: "website", customerUid, ownerType: request.auth?.token.firebase?.sign_in_provider === "anonymous" ? "guest" : customerUid ? "account" : "unlinked_guest", createdAt: admin.firestore.FieldValue.serverTimestamp() });
    if (customerUid) await saveCafeCustomerProfile(customerUid, { name: customerName, email, phone });
    return { authorizationUrl: payment.data.authorization_url, reference, orderId: orderRef.id, queueNumber: queue.queueNumber };
  } catch (error) {
    if (tableBooking?.bookingId) await firestore.collection("functionBookings").doc(tableBooking.bookingId).delete().catch(() => {});
    throw error;
  }
});

async function verifyPaystackReference(reference) {
  const secret = PAYSTACK_SECRET_KEY();
  if (!secret) throw new HttpsError("failed-precondition", "Payment verification is unavailable.");
  const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, { headers: { Authorization: `Bearer ${secret}` }, signal: AbortSignal.timeout(12000) });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.status || result.data?.status !== "success") return { paid: false };
  const orderId = result.data?.metadata?.orderId;
  let orderRef;
  if (typeof orderId === "string") orderRef = firestore.collection("menuOrders").doc(orderId);
  else {
    const matches = await firestore.collection("menuOrders").where("paymentReference", "==", reference).limit(1).get();
    if (matches.empty) return { paid: false };
    orderRef = matches.docs[0].ref;
  }
  const order = await orderRef.get();
  if (!order.exists || order.data().paymentReference !== reference || result.data.currency !== "ZAR" || Math.round(Number(order.data().estimatedTotal) * 100) !== Number(result.data.amount)) return { paid: false };
  if (order.data().status === "cancelled" || order.data().inventoryReservationReleased === true) {
    const refundResponse = await fetch("https://api.paystack.co/refund", { method: "POST", headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" }, body: JSON.stringify({ transaction: result.data.id }), signal: AbortSignal.timeout(12000) });
    const refund = await refundResponse.json().catch(() => ({}));
    await orderRef.set({ paymentStatus: refundResponse.ok && refund.status ? "refund_pending" : "paid_refund_review", capturedAfterCancellation: true, capturedPaymentAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
    if (!refundResponse.ok || !refund.status) logger.error("Paystack refund after cancelled order needs review", { orderId: orderRef.id, code: refund.code });
    return { paid: false, refundRequested: refundResponse.ok && Boolean(refund.status) };
  }
  await settleOrderInventory(orderRef, true);
  return { paid: true, orderId: orderRef.id, queueNumber: order.data().queueNumber || "" };
}

async function initializeCafeOrderPayment(orderRef, order) {
  const secret = PAYSTACK_SECRET_KEY();
  if (!secret) throw new HttpsError("failed-precondition", "Online payments are being set up. Please contact Life Café to order.");
  if (order.paymentStatus === "paid") throw new HttpsError("failed-precondition", "This order has already been paid.");
  if (["cancelled", "completed"].includes(String(order.status || "").toLowerCase())) throw new HttpsError("failed-precondition", "Payment is closed for this order.");
  const paymentLinkAge = Date.now() - Number(order.paymentLinkCreatedAtMs || 0);
  if (order.paymentAuthorizationUrl && paymentLinkAge >= 0 && paymentLinkAge < 23 * 60 * 60 * 1000) return { authorizationUrl: order.paymentAuthorizationUrl, reference: order.paymentReference };
  const amount = Math.round(Number(order.estimatedTotal || 0) * 100);
  const email = cleanString(order.email, 160).toLowerCase();
  if (amount < 100 || !/^\S+@\S+\.\S+$/.test(email)) throw new HttpsError("failed-precondition", "This order is missing valid payment details.");
  const reference = `life_${crypto.randomUUID()}`;
  const response = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ email, amount, currency: "ZAR", reference, callback_url: PAYSTACK_CALLBACK_URL(), metadata: { orderId: orderRef.id, customerName: cleanString(order.customerName || order.name, 120), phone: cleanString(order.phone, 40) } }),
    signal: AbortSignal.timeout(15000),
  });
  const payment = await response.json().catch(() => ({}));
  if (!response.ok || !payment.status || !payment.data?.authorization_url) throw new HttpsError("unavailable", "Could not start secure payment. Please try again.");
  await orderRef.set({ paymentReference: reference, paymentAuthorizationUrl: payment.data.authorization_url, paymentLinkCreatedAtMs: Date.now(), paymentStatus: "pending", paymentLinkCreatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  return { authorizationUrl: payment.data.authorization_url, reference };
}

exports.verifyCafePayment = onCall({ region: "us-central1", maxInstances: 20 }, async (request) => {
  const reference = cleanString(request.data?.reference, 100);
  if (!/^life_[a-f0-9-]{36}$/i.test(reference)) throw new HttpsError("invalid-argument", "Invalid payment reference.");
  return verifyPaystackReference(reference);
});

exports.releaseCancelledCafeOrderInventory = onDocumentUpdated("menuOrders/{orderId}", async (event) => {
  const before = event.data?.before?.data();
  const after = event.data?.after?.data();
  if (!before || !after || before.status === after.status || after.status !== "cancelled" || after.paymentStatus === "paid") return;
  await settleOrderInventory(event.data.after.ref, false);
});

exports.retryCafeOrderPayment = onCall({ region: "us-central1", maxInstances: 20 }, async (request) => {
  if (!hasAuth(request)) throw new HttpsError("unauthenticated", "Sign in or continue in the browser guest session that placed this order.");
  const orderId = cleanString(request.data?.orderId, 128);
  if (!/^[a-zA-Z0-9_-]+$/.test(orderId)) throw new HttpsError("invalid-argument", "Invalid order reference.");
  const orderRef = firestore.collection("menuOrders").doc(orderId);
  const snapshot = await orderRef.get();
  if (!snapshot.exists || snapshot.data().customerUid !== request.auth.uid) throw new HttpsError("not-found", "This order is not connected to your account.");
  return initializeCafeOrderPayment(orderRef, snapshot.data());
});

exports.updateCafeCustomerProfile = onCall({ region: "us-central1", maxInstances: 20 }, async (request) => {
  if (!hasAuth(request)) throw new HttpsError("unauthenticated", "Sign in or continue as a browser guest first.");
  const name = cleanString(request.data?.name, 120);
  const phone = cleanString(request.data?.phone, 40);
  if (!name) throw new HttpsError("invalid-argument", "Enter your name.");
  if (phone && phone.length < 7) throw new HttpsError("invalid-argument", "Enter a valid phone or WhatsApp number.");
  await saveCafeCustomerProfile(request.auth.uid, { name, email: request.auth.token.email || "", phone });
  return { saved: true };
});

exports.getCafeAccountActivity = onCall({ region: "us-central1", maxInstances: 20 }, async (request) => {
  if (!hasAuth(request)) throw new HttpsError("unauthenticated", "Sign in or continue as a browser guest first.");
  const uid = request.auth.uid;
  const [orders, bookings, catering] = await Promise.all([
    firestore.collection("menuOrders").where("customerUid", "==", uid).limit(50).get(),
    firestore.collection("functionBookings").where("customerUid", "==", uid).limit(50).get(),
    firestore.collection("cateringOrders").where("customerUid", "==", uid).limit(50).get(),
  ]);
  const millis = (value) => value?.toMillis?.() || 0;
  return {
    orders: orders.docs.map((doc) => {
      const data = doc.data();
      return { id: doc.id, queueNumber: data.queueNumber || "", customerName: data.customerName || "", items: Array.isArray(data.items) ? data.items : [], estimatedTotal: Number(data.estimatedTotal) || 0, status: data.status || "placed", paymentStatus: data.paymentStatus || "pending", arrivalDate: data.arrivalDate || "", arrivalTime: data.arrivalTime || "", fulfillment: data.fulfillment || "pickup", assignedChefName: data.assignedChefName || "", createdAtMs: millis(data.createdAt) };
    }).sort((a, b) => b.createdAtMs - a.createdAtMs),
    bookings: [...bookings.docs.map((doc) => ({ doc, collection: "functionBookings" })), ...catering.docs.map((doc) => ({ doc, collection: "cateringOrders" }))].map(({ doc, collection }) => {
      const data = doc.data();
      return { id: doc.id, collection, eventType: data.eventType || "Booking", eventDate: data.eventDate || "", eventTime: data.eventTime || "", guests: Number(data.guests) || 0, status: data.status || "pending", assignedWaiterName: data.assignedWaiterName || "", createdAtMs: millis(data.createdAt) };
    }).sort((a, b) => b.createdAtMs - a.createdAtMs),
  };
});

exports.beginCafeGuestOrderClaim = onCall({ region: "us-central1", maxInstances: 20 }, async (request) => {
  if (!hasAuth(request) || request.auth.token.firebase?.sign_in_provider !== "anonymous") throw new HttpsError("failed-precondition", "Start this transfer from the browser guest session that contains your orders.");
  const token = crypto.randomBytes(32).toString("base64url");
  const ticketId = crypto.createHash("sha256").update(token).digest("hex");
  await firestore.collection("cafeGuestClaimTickets").doc(ticketId).set({ guestUid: request.auth.uid, expiresAt: admin.firestore.Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000), createdAt: admin.firestore.FieldValue.serverTimestamp() });
  return { claimToken: token, expiresInSeconds: 86400 };
});

exports.claimCafeGuestOrderHistory = onCall({ region: "us-central1", maxInstances: 10 }, async (request) => {
  if (!hasAuth(request) || request.auth.token.firebase?.sign_in_provider === "anonymous") throw new HttpsError("unauthenticated", "Sign in to the account that should receive this guest history.");
  const token = cleanString(request.data?.claimToken, 100);
  if (token.length < 32) throw new HttpsError("invalid-argument", "The guest history transfer code is invalid or expired.");
  const ticketRef = firestore.collection("cafeGuestClaimTickets").doc(crypto.createHash("sha256").update(token).digest("hex"));
  let guestUid = "";
  await firestore.runTransaction(async (transaction) => {
    const ticket = await transaction.get(ticketRef);
    if (!ticket.exists) throw new HttpsError("not-found", "The guest history transfer has expired. Sign in again from the guest browser.");
    const data = ticket.data();
    if (data.claimedBy && data.claimedBy !== request.auth.uid) throw new HttpsError("permission-denied", "This guest history transfer has already been used.");
    if (!data.claimedBy && data.expiresAt?.toMillis?.() < Date.now()) throw new HttpsError("deadline-exceeded", "The guest history transfer expired. Start again from the guest browser.");
    guestUid = data.guestUid;
    transaction.set(ticketRef, { claimedBy: request.auth.uid, claimedAt: data.claimedAt || admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  });
  if (!guestUid || guestUid === request.auth.uid) throw new HttpsError("failed-precondition", "There is no separate guest history to transfer.");
  let moved = 0;
  for (const collectionName of ["menuOrders", "functionBookings", "cateringOrders"]) {
    const matches = await firestore.collection(collectionName).where("customerUid", "==", guestUid).limit(450).get();
    for (let offset = 0; offset < matches.docs.length; offset += 400) {
      const batch = firestore.batch();
      matches.docs.slice(offset, offset + 400).forEach((doc) => batch.update(doc.ref, { customerUid: request.auth.uid, ownerType: "account", accountClaimedAt: admin.firestore.FieldValue.serverTimestamp() }));
      await batch.commit();
      moved += Math.min(400, matches.docs.length - offset);
    }
  }
  await firestore.collection("cafeGuestClaimTickets").doc(crypto.createHash("sha256").update(token).digest("hex")).set({ completedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  return { claimedCount: moved };
});

exports.completeCafeWhatsAppAccountLink = onCall({ region: "us-central1", maxInstances: 10 }, async (request) => {
  if (!hasAuth(request)) throw new HttpsError("unauthenticated", "Sign in or continue as a browser guest first.");
  const phone = phoneIdentity(request.data?.phone);
  const code = cleanString(request.data?.code, 6);
  if (phone.length < 8 || !/^\d{6}$/.test(code)) throw new HttpsError("invalid-argument", "Enter the WhatsApp number and its six-digit linking code.");
  const phoneHash = phoneIdentityHash(phone);
  const secret = process.env.WHATSAPP_LINK_SECRET || "";
  if (!secret) throw new HttpsError("failed-precondition", "WhatsApp account linking is not configured yet.");
  const challengeRef = firestore.collection("cafeWhatsAppLinkChallenges").doc(phoneHash);
  const linkRef = firestore.collection("cafeWhatsAppLinks").doc(phoneHash);
  const candidateHash = crypto.createHmac("sha256", secret).update(`${phoneHash}:${code}`).digest("hex");
  let challengeError = "";
  await firestore.runTransaction(async (transaction) => {
    const [challenge, link] = await Promise.all([transaction.get(challengeRef), transaction.get(linkRef)]);
    if (link.exists && link.data().uid === request.auth.uid) return;
    if (!challenge.exists || challenge.data().expiresAt?.toMillis?.() < Date.now() || challenge.data().attempts >= 5) { challengeError = "expired"; return; }
    if (!constantTimeEqual(challenge.data().codeHash, candidateHash)) {
      transaction.update(challengeRef, { attempts: admin.firestore.FieldValue.increment(1) });
      challengeError = "incorrect";
      return;
    }
    transaction.set(linkRef, { uid: request.auth.uid, phoneHash, linkedAt: admin.firestore.FieldValue.serverTimestamp() });
    transaction.update(challengeRef, { usedAt: admin.firestore.FieldValue.serverTimestamp(), linkedUid: request.auth.uid });
  });
  if (challengeError === "expired") throw new HttpsError("deadline-exceeded", "The WhatsApp linking code expired. Send *link account* in WhatsApp to get a new one.");
  if (challengeError === "incorrect") throw new HttpsError("permission-denied", "That WhatsApp linking code is incorrect.");
  let moved = 0;
  for (const collectionName of ["menuOrders", "functionBookings", "cateringOrders"]) {
    const matches = await firestore.collection(collectionName).where("phone", "==", phone).limit(450).get();
    for (let offset = 0; offset < matches.docs.length; offset += 400) {
      const batch = firestore.batch();
      matches.docs.slice(offset, offset + 400).forEach((doc) => batch.update(doc.ref, { customerUid: request.auth.uid, ownerType: request.auth.token.firebase?.sign_in_provider === "anonymous" ? "guest" : "account", accountLinkedAt: admin.firestore.FieldValue.serverTimestamp() }));
      await batch.commit();
      moved += Math.min(400, matches.docs.length - offset);
    }
  }
  await saveCafeCustomerProfile(request.auth.uid, { phone });
  return { linked: true, historyCount: moved };
});

async function createTableReservationWithWaiter(booking) {
  const bookingRef = firestore.collection("functionBookings").doc();
  let assignedWaiterName = "";
  let assignedTableName = "";
  let assignedTableId = "";
  await firestore.runTransaction(async (transaction) => {
    const roster = await transaction.get(firestore.collection("staffMembers").where("role", "==", "waiter"));
    const tableSnapshot = await transaction.get(firestore.collection("cafeTables").where("isActive", "==", true));
    const sameDayBookings = await transaction.get(firestore.collection("functionBookings").where("eventDate", "==", booking.eventDate));
    const available = roster.docs.filter((waiter) => waiter.data().isActive === true);
    const toMinutes = (time) => { const [hours, minutes] = String(time || "").split(":").map(Number); return hours * 60 + minutes; };
    const requestedMinutes = toMinutes(booking.eventTime);
    const reserved = sameDayBookings.docs.filter((doc) => doc.data().status !== "cancelled" && doc.data().tableId && Math.abs(toMinutes(doc.data().eventTime) - requestedMinutes) < 120).map((doc) => doc.data().tableId);
    const table = tableSnapshot.docs
      .filter((doc) => doc.data().status !== "occupied" && Number(doc.data().capacity) >= Number(booking.guests || 1) && !reserved.includes(doc.id))
      .sort((a, b) => Number(a.data().capacity) - Number(b.data().capacity) || String(a.data().name).localeCompare(String(b.data().name)))[0];
    if (!table) throw new HttpsError("failed-precondition", "No open table fits your party at that time. Please choose another time or contact Life Café.");
    assignedTableId = table.id;
    assignedTableName = cleanString(table.data().name, 60);
    const stats = await Promise.all(available.map(async (waiter) => ({ waiter, ref: firestore.collection("waiterAssignmentStats").doc(waiter.id), snap: await transaction.get(firestore.collection("waiterAssignmentStats").doc(waiter.id)) })));
    stats.sort((a, b) => (Number(a.snap.data()?.reservationCount) || 0) - (Number(b.snap.data()?.reservationCount) || 0) || a.waiter.id.localeCompare(b.waiter.id));
    const chosen = stats[0];
    assignedWaiterName = chosen ? cleanString(chosen.waiter.data().name, 120) : "";
    const record = {
      ...booking,
      tableId: assignedTableId,
      tableName: assignedTableName,
      tableStatus: "reserved",
      ...(chosen ? {
        assignedWaiterId: chosen.waiter.id,
        assignedWaiterName,
        assignmentStatus: "assigned",
      } : { assignedWaiterId: null, assignedWaiterName: "", assignmentStatus: "unassigned" }),
      assignmentMethod: "balanced_active_waiters",
    };
    transaction.set(bookingRef, record);
    // Touch the chosen table in the transaction so concurrent checkouts contend on the same doc.
    // A retried transaction sees the first reservation and chooses another table or rejects.
    transaction.update(table.ref, { lastReservedAt: admin.firestore.FieldValue.serverTimestamp() });
    if (chosen) transaction.set(chosen.ref, {
      reservationCount: (Number(chosen.snap.data()?.reservationCount) || 0) + 1,
      lastReservationAssignedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });
  });
  return { bookingId: bookingRef.id, assignedWaiterName, tableId: assignedTableId, tableName: assignedTableName };
}

exports.checkCafeReelAvailability = onCall({ region: "us-central1", maxInstances: 20 }, async (request) => {
  const data = request.data || {};
  const kind = data.kind === "venue" ? "venue" : "table";
  const date = cleanString(data.date, 10);
  const time = cleanString(data.time, 5);
  const guests = Math.max(1, Math.min(60, Math.round(Number(data.guests) || 1)));
  const itemId = cleanString(data.itemId, 128);
  if (!isValidVisitDate(date) || !isValidVisitTime(time)) throw new HttpsError("invalid-argument", "Choose a valid future date and time.");
  if (kind === "venue") {
    const item = itemId ? await firestore.collection("serviceCatalogues").doc(itemId).get() : null;
    if (item && (!item.exists || item.data().serviceType !== "venue" || item.data().isActive !== true)) return { available: false, message: "This venue listing is no longer available." };
    const bookings = await firestore.collection("functionBookings").where("eventDate", "==", date).get();
    const conflict = bookings.docs.some((doc) => doc.data().status !== "cancelled" && String(doc.data().eventType || "").toLowerCase().includes("venue") && (!itemId || doc.data().serviceId === itemId));
    return { available: !conflict, message: conflict ? "A venue booking already exists on that date. Please ask the team about another date." : "No matching venue booking is recorded for that date. The Life Café team must confirm the request." };
  }
  const [tables, bookings] = await Promise.all([
    firestore.collection("cafeTables").where("isActive", "==", true).get(),
    firestore.collection("functionBookings").where("eventDate", "==", date).get(),
  ]);
  const toMinutes = (value) => { const [hours, minutes] = String(value || "").split(":").map(Number); return hours * 60 + minutes; };
  const requestedMinutes = toMinutes(time);
  const reserved = bookings.docs.filter((doc) => doc.data().status !== "cancelled" && doc.data().tableId && Math.abs(toMinutes(doc.data().eventTime) - requestedMinutes) < 120).map((doc) => doc.data().tableId);
  const available = tables.docs.filter((doc) => doc.data().status !== "occupied" && Number(doc.data().capacity) >= guests && !reserved.includes(doc.id)).sort((a, b) => Number(a.data().capacity) - Number(b.data().capacity));
  return available.length
    ? { available: true, message: `There is an open table for ${guests} guest${guests === 1 ? "" : "s"} at ${time}.`, options: available.slice(0, 5).map((doc) => `${cleanString(doc.data().name, 60)} (seats ${doc.data().capacity})`) }
    : { available: false, message: `No open table currently fits ${guests} guest${guests === 1 ? "" : "s"} at ${time}. Please choose another time or contact Life Café.` };
});

exports.createCafeTableReservation = onCall({ region: "us-central1", maxInstances: 20 }, async (request) => {
  const data = request.data || {};
  const name = cleanString(data.name, 120);
  const email = cleanString(data.email, 160).toLowerCase();
  const phone = cleanString(data.phone, 40);
  const eventDate = cleanString(data.date, 10);
  const eventTime = cleanString(data.time, 5);
  const guests = Number(data.guests);
  const notes = cleanString(data.notes, 1000);
  if (!name || phone.length < 5 || !isValidVisitDate(eventDate) || !isValidVisitTime(eventTime) || !Number.isInteger(guests) || guests < 1 || guests > 60) {
    throw new HttpsError("invalid-argument", "Enter your name, phone, visit date and time, and guest count.");
  }
  if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new HttpsError("invalid-argument", "Enter a valid email address.");
  const customerUid = request.auth?.uid || "";
  const booking = await createTableReservationWithWaiter({ name, email, phone, eventDate, eventTime, guests, eventType: "Table Reservation", notes, selectedPlatters: [], status: "pending", source: "website", customerUid, ownerType: request.auth?.token.firebase?.sign_in_provider === "anonymous" ? "guest" : customerUid ? "account" : "unlinked_guest", createdAt: admin.firestore.FieldValue.serverTimestamp() });
  if (customerUid) await saveCafeCustomerProfile(customerUid, { name, email, phone });
  return { bookingId: booking.bookingId, assignedWaiterName: booking.assignedWaiterName };
});

exports.createCafeServiceRequest = onCall({ region: "us-central1", maxInstances: 20 }, async (request) => {
  const data = request.data || {};
  const name = cleanString(data.name, 120);
  const email = cleanString(data.email, 160).toLowerCase();
  const phone = cleanString(data.phone, 40);
  const eventDate = cleanString(data.eventDate, 30);
  const eventTime = cleanString(data.eventTime, 20);
  const eventType = cleanString(data.eventType, 80);
  const notes = cleanString(data.notes, 1500);
  const guests = Math.max(2, Math.min(60, Math.round(Number(data.guests) || 2)));
  const selectedPlatters = Array.isArray(data.selectedPlatters) ? data.selectedPlatters.slice(0, 20).map((item) => cleanString(item, 100)).filter(Boolean) : [];
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || phone.length < 5 || !isValidVisitDate(eventDate) || !eventType) throw new HttpsError("invalid-argument", "Enter your name, valid email and phone details, event type, and a future requested date.");
  const collectionName = eventType.startsWith("Catering:") ? "cateringOrders" : "functionBookings";
  const customerUid = request.auth?.uid || "";
  const doc = await firestore.collection(collectionName).add({ name, email, phone, eventDate, eventTime, guests, eventType, notes, selectedPlatters, status: "pending", source: "website", customerUid, ownerType: request.auth?.token.firebase?.sign_in_provider === "anonymous" ? "guest" : customerUid ? "account" : "unlinked_guest", createdAt: admin.firestore.FieldValue.serverTimestamp() });
  if (customerUid) await saveCafeCustomerProfile(customerUid, { name, email, phone });
  return { requestId: doc.id };
});

exports.paystackWebhook = onRequest({ region: "us-central1", maxInstances: 10 }, async (req, res) => {
  if (req.method !== "POST") return res.sendStatus(405);
  const signature = req.get("x-paystack-signature") || "";
  const expected = require("node:crypto").createHmac("sha512", PAYSTACK_SECRET_KEY()).update(req.rawBody).digest("hex");
  if (!constantTimeEqual(signature, expected)) return res.sendStatus(401);
  const event = req.body || {};
  res.sendStatus(200);
  if (event.event === "charge.success" && typeof event.data?.reference === "string") {
    try { await verifyPaystackReference(event.data.reference); }
    catch (error) { logger.error("Paystack webhook verification failed", { message: error.message }); }
  }
});

const GRAPH_VERSION = process.env.WHATSAPP_API_VERSION || "v23.0";
const MAX_BODY_BYTES = 1024 * 1024;

function constantTimeEqual(actual, expected) {
  if (typeof actual !== "string" || typeof expected !== "string") return false;
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function verifySignature(req, secret) {
  const signature = req.get("x-hub-signature-256") || "";
  if (!/^sha256=[a-f0-9]{64}$/i.test(signature)) return false;
  const digest = crypto.createHmac("sha256", secret).update(req.rawBody).digest("hex");
  return constantTimeEqual(signature.toLowerCase(), `sha256=${digest}`);
}

exports.whatsappWebhook = onRequest(
  { region: "us-central1", maxInstances: 10 },
  async (req, res) => {
    if (req.method === "GET") {
      const mode = req.query["hub.mode"];
      const token = req.query["hub.verify_token"];
      const challenge = req.query["hub.challenge"];
      if (mode === "subscribe" && constantTimeEqual(token, process.env.WHATSAPP_VERIFY_TOKEN) && typeof challenge === "string") {
        return res.status(200).type("text/plain").send(challenge);
      }
      return res.sendStatus(403);
    }

    if (req.method !== "POST") {
      res.set("Allow", "GET, POST");
      return res.sendStatus(405);
    }
    if (!req.rawBody || req.rawBody.length > MAX_BODY_BYTES) return res.sendStatus(413);
    if (!verifySignature(req, process.env.WHATSAPP_APP_SECRET || "")) return res.sendStatus(401);

    let payload;
    try {
      payload = req.body && typeof req.body === "object" ? req.body : JSON.parse(req.rawBody.toString("utf8"));
    } catch {
      return res.sendStatus(400);
    }

    // Acknowledge before calling the Graph API so Meta doesn't retry a message while we reply.
    res.sendStatus(200);
    if (payload.object !== "whatsapp_business_account") return;

    const messages = [];
    for (const entry of payload.entry || []) {
      for (const change of entry.changes || []) {
        if (change.field !== "messages") continue;
        for (const message of change.value?.messages || []) {
          if (message.type === "text" && typeof message.from === "string" && typeof message.text?.body === "string") {
            messages.push({ from: message.from, id: message.id, body: message.text.body.slice(0, 1000), lastInboundAtMs: Number(message.timestamp) * 1000 || Date.now() });
          }
        }
      }
    }

    for (const message of messages) {
      try {
        const replyText = await handleWhatsAppGuestFlow(message.from, message.body, message.lastInboundAtMs);
        const response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: message.from,
            context: { message_id: message.id },
            type: "text",
            text: { preview_url: true, body: replyText },
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          logger.error("WhatsApp reply failed", { status: response.status, code: error.error?.code });
        }
      } catch (error) {
        logger.error("WhatsApp reply request failed", { message: error.message });
      }
    }
  },
);

exports.notifyWhatsAppReservationStatus = onDocumentUpdated("functionBookings/{bookingId}", async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!before || !after || after.source !== "whatsapp" || before.status === after.status || after.cancelledFrom === "whatsapp") return;
  if (!["confirmed", "cancelled"].includes(String(after.status || ""))) return;
  const message = after.status === "confirmed"
    ? `Life Café confirmed your table reservation for ${after.eventDate} at ${after.eventTime}. We look forward to seeing you.`
    : `Life Café cancelled your table reservation for ${after.eventDate} at ${after.eventTime}. Reply *status* if you need help.`;
  await sendWhatsAppNotification(after.phone, message, after.whatsappLastInboundAtMs);
});

exports.notifyWhatsAppMenuOrderStatus = onDocumentUpdated("menuOrders/{orderId}", async (event) => {
  const before = event.data?.before.data();
  const after = event.data?.after.data();
  if (!before || !after || after.source !== "whatsapp") return;
  let message = "";
  if (before.paymentStatus !== after.paymentStatus && after.paymentStatus === "paid") {
    message = `Paystack confirmed your Life Café payment of R${Number(after.estimatedTotal || 0).toFixed(2)}. Your order is with the team for ${after.arrivalDate} at ${after.arrivalTime}.`;
  } else if (before.status !== after.status && ["preparing", "prepared", "ready", "served", "completed", "cancelled"].includes(String(after.status || "")) && after.cancelledFrom !== "whatsapp") {
    const statusCopy = { preparing: "is being prepared", prepared: "has been prepared", ready: "is ready", served: "has been served", completed: "is complete", cancelled: "was cancelled" };
    message = "Life Café update" + (after.queueNumber ? ` for ${after.queueNumber}` : "") + `: your order ${statusCopy[after.status] || after.status}.`;
  }
  if (message) await sendWhatsAppNotification(after.phone, message, after.whatsappLastInboundAtMs);
});

exports.cleanupStaleWhatsAppSessions = onSchedule({ schedule: "every 24 hours", timeZone: "Africa/Johannesburg", region: "us-central1", maxInstances: 1 }, async () => {
  const cutoff = admin.firestore.Timestamp.fromMillis(Date.now() - 14 * 24 * 60 * 60 * 1000);
  let removed = 0;
  while (true) {
    const stale = await firestore.collection("whatsappSessions").where("updatedAt", "<=", cutoff).limit(450).get();
    if (stale.empty) break;
    const batch = firestore.batch();
    stale.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
    removed += stale.size;
  }
  logger.info("Expired WhatsApp guest sessions cleaned", { removed });
});

function waSessionRef(phone) { return firestore.collection("whatsappSessions").doc(phone); }
async function getLinkedCafeUid(phone) {
  const link = await firestore.collection("cafeWhatsAppLinks").doc(phoneIdentityHash(phone)).get();
  return link.exists ? cleanString(link.data().uid, 128) : "";
}

async function saveWhatsAppSession(ref, data, lastInboundAtMs) {
  await ref.set({ ...data, lastInboundAtMs, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
}

async function listWhatsAppGuestActivity(phone) {
  const [orders, reservations] = await Promise.all([
    firestore.collection("menuOrders").where("phone", "==", phone).limit(10).get(),
    firestore.collection("functionBookings").where("phone", "==", phone).limit(10).get(),
  ]);
  return [
    ...orders.docs.map((doc) => ({ collection: "menuOrders", id: doc.id, ...doc.data() })),
    ...reservations.docs.map((doc) => ({ collection: "functionBookings", id: doc.id, ...doc.data() })),
  ].sort((a, b) => String(b.eventDate || b.arrivalDate || "").localeCompare(String(a.eventDate || a.arrivalDate || "")));
}

function formatWhatsAppActivity(records) {
  const active = records.filter((record) => !["completed", "cancelled", "canceled"].includes(String(record.status || "").toLowerCase())).slice(0, 5);
  if (!active.length) return "I couldn't find any active Life Café orders or table reservations for this WhatsApp number.";
  return `Your current Life Café requests:\n${active.map((record, index) => {
    const kind = record.collection === "menuOrders" ? "Order" : "Table booking";
    const detail = record.collection === "menuOrders" ? `${record.paymentStatus === "paid" ? "paid" : "payment pending"} · R${Number(record.estimatedTotal || 0).toFixed(2)}` : `${record.guests || 0} guest(s)`;
    return `${index + 1}. ${kind} ${record.id.slice(0, 8)} · ${record.arrivalDate || record.eventDate || "date pending"} ${record.arrivalTime || record.eventTime || ""} · ${detail} · ${record.status || "pending"}`;
  }).join("\n")}\n\nTo cancel one, reply *cancel booking* or *cancel order*.`;
}

async function cancelWhatsAppGuestRequest(phone, requestType, target) {
  const collectionName = requestType === "order" ? "menuOrders" : "functionBookings";
  const ref = firestore.collection(collectionName).doc(target.id);
  const snapshot = await ref.get();
  if (!snapshot.exists || snapshot.data().phone !== phone) return "I couldn't find that request for this WhatsApp number. Reply *status* to see active requests.";
  const record = snapshot.data();
  if (["completed", "cancelled", "canceled"].includes(String(record.status || "").toLowerCase())) return "That request is already closed.";
  if (requestType === "order" && record.paymentStatus === "paid") {
    await ref.set({ cancellationRequested: true, cancellationRequestedAt: admin.firestore.FieldValue.serverTimestamp(), cancellationRequestedFrom: "whatsapp" }, { merge: true });
    return "I’ve sent your paid order cancellation request to the Life Café team. They’ll review any refund and contact you.";
  }
  await ref.set({ status: "cancelled", cancelledAt: admin.firestore.FieldValue.serverTimestamp(), cancelledFrom: "whatsapp" }, { merge: true });
  return requestType === "order" ? "Your unpaid order has been cancelled." : "Your table reservation has been cancelled.";
}

async function handleWhatsAppGuestFlow(phone, text, lastInboundAtMs = Date.now()) {
  const message = text.trim();
  const normalized = message.toLowerCase();
  const ref = waSessionRef(phone);
  const snap = await ref.get();
  let session = snap.exists ? snap.data() : null;
  if (session) await saveWhatsAppSession(ref, {}, lastInboundAtMs);
  if (/^(link|connect)\s+(my\s+)?account$/i.test(message)) {
    const secret = process.env.WHATSAPP_LINK_SECRET || "";
    if (!secret) return "Account linking is not available just yet. You can continue as a browser guest or use WhatsApp orders and bookings without an account.";
    const normalizedPhone = phoneIdentity(phone);
    const phoneHash = phoneIdentityHash(normalizedPhone);
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
    await firestore.collection("cafeWhatsAppLinkChallenges").doc(phoneHash).set({ phoneHash, codeHash: crypto.createHmac("sha256", secret).update(`${phoneHash}:${code}`).digest("hex"), attempts: 0, expiresAt: admin.firestore.Timestamp.fromMillis(Date.now() + 10 * 60 * 1000), createdAt: admin.firestore.FieldValue.serverTimestamp() });
    return `Your Life Café account link code is ${code}. Enter it with your WhatsApp number in the Account section on our website within 10 minutes. Never share this code with anyone.`;
  }
  if (["reset", "restart", "start over"].includes(normalized)) {
    await ref.delete().catch(() => {});
      return "No problem, I’ve cleared this chat flow. Reply *book* for a table reservation, *order* to order meals, *pay* for an unpaid order link, *status* to check requests, or *link account* to connect your website account.";
  }
  if (["status", "order status", "booking status", "my bookings", "my orders"].includes(normalized)) {
    return formatWhatsAppActivity(await listWhatsAppGuestActivity(phone));
  }
  if (["pay", "payment", "pay order", "payment link"].includes(normalized)) {
    const pending = await firestore.collection("menuOrders").where("phone", "==", phone).limit(30).get();
    const orderDoc = pending.docs.map((doc) => ({ doc, data: doc.data() }))
      .filter(({ data }) => data.paymentStatus !== "paid" && !["cancelled", "completed"].includes(String(data.status || "").toLowerCase()))
      .sort((a, b) => (b.data.createdAt?.toMillis?.() || 0) - (a.data.createdAt?.toMillis?.() || 0))[0];
    if (!orderDoc) return "There are no unpaid Life Café orders for this WhatsApp number. Reply *status* to check your orders.";
    try {
      const payment = await initializeCafeOrderPayment(orderDoc.doc.ref, orderDoc.data);
      return `Your secure payment link for order ${orderDoc.doc.id.slice(0, 8)} is ready: ${payment.authorizationUrl}\n\nWe’ll confirm your order once Paystack reports the payment.`;
    } catch (error) {
      logger.error("WhatsApp payment link retry failed", { code: error.code || "unknown" });
      return "I couldn't create a payment link right now. Please try again shortly or contact Life Café.";
    }
  }
  if (normalized === "cancel") return "To cancel a request, send *cancel booking* or *cancel order*. To stop the current chat flow, send *start over*.";
  if (/^cancel\s+(?:my\s+)?(?:booking|reservation|order)s?$/i.test(message)) {
    const requestType = /order/i.test(message) ? "order" : "booking";
    const records = await listWhatsAppGuestActivity(phone);
    const active = records.filter((record) => {
      if (["completed", "cancelled", "canceled"].includes(String(record.status || "").toLowerCase())) return false;
      return requestType === "order" ? record.collection === "menuOrders" : record.collection === "functionBookings" && record.eventType === "Table Reservation";
    }).slice(0, 8);
    if (!active.length) return requestType === "order" ? "I couldn't find an active order to cancel. Reply *status* to check requests." : "I couldn't find an active table reservation to cancel. Reply *status* to check requests.";
    if (active.length === 1) return cancelWhatsAppGuestRequest(phone, requestType, active[0]);
    const targets = active.map((record) => ({ id: record.id, requestType, label: record.id.slice(0, 8), date: record.eventDate || record.arrivalDate || "date pending" }));
    await saveWhatsAppSession(ref, { flow: "cancel_selection", targets }, lastInboundAtMs);
    return `Which request should I cancel? Reply with its number:\n${targets.map((target, index) => `${index + 1}. ${target.requestType === "order" ? "Order" : "Table booking"} ${target.label} · ${target.date}`).join("\n")}`;
  }
  if (session?.flow === "cancel_selection") {
    const selectedIndex = Number(message) - 1;
    const target = Array.isArray(session.targets) ? session.targets[selectedIndex] : null;
    if (!target) return "Reply with one of the numbers in the cancellation list, or send *start over*.";
    await ref.delete().catch(() => {});
    return cancelWhatsAppGuestRequest(phone, target.requestType, target);
  }
  if (!session || ["hi", "hello", "hey", "menu", "start"].includes(normalized)) {
    if (normalized === "book" || normalized.includes("reserv")) session = { flow: "reservation", step: "name" };
    else if (normalized === "order" || normalized.includes("food order")) session = { flow: "order", step: "items" };
    else {
      await saveWhatsAppSession(ref, { flow: "start" }, lastInboundAtMs);
      return "Welcome to Life Café at New Life Church Witbank. Reply *book* to reserve a table, *order* to order meals, *pay* for an unpaid order link, or *status* to check requests. No account is needed. Send *link account* to connect WhatsApp activity to your website account. Reply *start over* to clear a chat flow.";
    }
    await saveWhatsAppSession(ref, session, lastInboundAtMs);
    return session.step === "name" ? "What name should I put on the table reservation?" : "What would you like to order? Send item names, sizes and quantities, for example: Chicken Burger (Large) x1; Cappuccino (Regular) x2. Add choices in [brackets], e.g. Burger [Sides=Chips+Salad] (Large) x1. Reply *menu* to see available items.";
  }
  if (normalized === "menu" && session.flow === "order") {
    const [foods, drinks] = await Promise.all([firestore.collection("menuItems").where("isAvailable", "==", true).limit(35).get(), firestore.collection("coffeeDrinks").where("isAvailable", "==", true).limit(25).get()]);
    const names = [...foods.docs, ...drinks.docs].map((d) => { const item = d.data(); const sizes = Array.isArray(item.sizes) ? item.sizes.map((size) => size.label).join("/") : ""; const groups = Array.isArray(item.choiceGroups) ? item.choiceGroups.map((group) => `${group.name} (${group.minSelections}-${group.maxSelections}): ${group.options.map((option) => option.label).join(", ")}`).join("; ") : ""; const soldOut = typeof item.stockQuantity === "number" && item.stockQuantity - (Number(item.reservedQuantity) || 0) <= 0; return `${cleanString(item.name, 60)} R${Number(item.price) || 0}${sizes ? ` · Sizes: ${sizes}` : ""}${groups ? ` · Choices: ${groups}` : ""}${soldOut ? " · SOLD OUT" : ""}`; });
    return names.length ? `Available today:\n${names.join("\n")}\n\nReply with item names, sizes and quantities. Separate items with a semicolon.` : "I can’t load the menu right now. Please try again shortly.";
  }
  if (session.flow === "start") {
    if (/^(1|book|booking|table|reservation)$/i.test(message)) { session = { flow: "reservation", step: "name" }; await saveWhatsAppSession(ref, session, lastInboundAtMs); return "What name should I put on the table reservation?"; }
    if (/^(2|order|food)$/i.test(message)) { session = { flow: "order", step: "items" }; await saveWhatsAppSession(ref, session, lastInboundAtMs); return "What would you like to order? Send item names, sizes and quantities, for example: Chicken Burger (Large) x1; Cappuccino (Regular) x2. Add choices in [brackets], e.g. Burger [Sides=Chips+Salad] (Large) x1. Reply *menu* to view items."; }
    return "Reply *book* to reserve a table or *order* to order meals.";
  }
  if (session.flow === "reservation") {
    const next = { ...session };
    if (session.step === "name") { next.name = cleanString(message, 120); next.step = "date"; await saveWhatsAppSession(ref, next, lastInboundAtMs); return "What date would you like to visit? Please use YYYY-MM-DD."; }
    if (session.step === "date") { if (!isValidVisitDate(message)) return "Please enter a future date as YYYY-MM-DD."; next.date = message; next.step = "time"; await saveWhatsAppSession(ref, next, lastInboundAtMs); return "What time would you like to arrive? Please use 24-hour time, such as 09:30."; }
    if (session.step === "time") { if (!isValidVisitTime(message)) return "Please enter the time as HH:MM, such as 09:30."; next.time = message; next.step = "guests"; await saveWhatsAppSession(ref, next, lastInboundAtMs); return "How many guests should I reserve for?"; }
    if (session.step === "guests") {
      const guests = Number(message);
      if (!Number.isInteger(guests) || guests < 2 || guests > 60) return "Please enter a guest count from 2 to 60.";
      const customerUid = await getLinkedCafeUid(phone);
      const booking = await createTableReservationWithWaiter({ name: cleanString(session.name, 120) || "WhatsApp Guest", email: "", phone, eventDate: session.date, eventTime: session.time, guests, eventType: "Table Reservation", notes: "Guest table reservation via WhatsApp. Please confirm availability.", selectedPlatters: [], status: "pending", source: "whatsapp", customerUid, ownerType: customerUid ? "account" : "guest", whatsappLastInboundAtMs: lastInboundAtMs, createdAt: admin.firestore.FieldValue.serverTimestamp() });
      await ref.delete();
      return `Thanks ${cleanString(session.name, 80)}. Your table request for ${guests} guest(s) on ${session.date} at ${session.time} is in. Table: ${booking.tableName}. ${booking.assignedWaiterName ? `Your waiter is ${booking.assignedWaiterName}.` : "Life Café will assign your waiter."} Reference: ${booking.bookingId.slice(0, 8)}.`;
    }
  }
  if (session.flow === "order") {
    const next = { ...session };
    if (session.step === "items") {
      const [foods, drinks] = await Promise.all([firestore.collection("menuItems").where("isAvailable", "==", true).limit(100).get(), firestore.collection("coffeeDrinks").where("isAvailable", "==", true).limit(100).get()]);
      const products = [...foods.docs.map((d) => ({ id: d.id, catalog: "menuItems", ...d.data() })), ...drinks.docs.map((d) => ({ id: d.id, catalog: "coffeeDrinks", ...d.data() }))];
      const parts = message.split(/[;\n]+/).map((part) => part.trim()).filter(Boolean);
      const items = [];
      for (const part of parts) {
        const qtyMatch = part.match(/(?:\s*[x×]\s*(\d+)|\s+(\d+))\s*$/i);
        const quantity = Math.max(1, Math.min(20, Number(qtyMatch?.[1] || qtyMatch?.[2] || 1)));
        const cleanPart = part.replace(/(?:\s*[x×]\s*\d+|\s+\d+)\s*$/i, "").trim();
        const optionMatch = cleanPart.match(/\[([^\]]+)\]/);
        const sizeMatch = cleanPart.match(/\(([^()]*)\)\s*$/);
        const term = cleanPart.replace(/\[[^\]]+\]/g, "").replace(/\([^()]*\)\s*$/g, "").trim().toLowerCase();
        const product = products.find((p) => String(p.name || "").toLowerCase() === term) || products.find((p) => String(p.name || "").toLowerCase().includes(term));
        if (!product || !Number(product.price)) return `I couldn't find “${term}” on today's menu. Reply *menu* to see choices, or send the complete item list again.`;
        const availableToday = typeof product.stockQuantity === "number" ? Math.max(0, product.stockQuantity - (Number(product.reservedQuantity) || 0)) : null;
        if (availableToday === 0) return `${cleanString(product.name, 80)} is sold out for today. Please reply *menu* to see available choices.`;
        if (availableToday !== null && availableToday < quantity) return `There are only ${availableToday} ${cleanString(product.name, 80)} available today. Please resend the full list with a quantity of ${availableToday} or less.`;
        const size = sizeMatch ? (Array.isArray(product.sizes) ? product.sizes.find((entry) => String(entry.label || '').toLowerCase() === sizeMatch[1].trim().toLowerCase()) : null) : null;
        if (Array.isArray(product.sizes) && product.sizes.length && !size) return `${cleanString(product.name, 80)} has these sizes: ${product.sizes.map((entry) => `${entry.label}${Number(entry.priceDelta) ? ` (+R${Number(entry.priceDelta)})` : ''}`).join(', ')}. Please send the full order again with one size in parentheses, for example: ${cleanString(product.name, 60)} (${product.sizes[0].label}) x${quantity}.`;
        if (sizeMatch && !size) return `I couldn't find that size for ${cleanString(product.name, 80)}. Available sizes: ${(product.sizes || []).map((entry) => entry.label).join(', ')}.`;
        const option = optionMatch?.[1]?.trim() || '';
        let optionNote = '';
        if (option.includes('=')) {
          const [groupName, labelsText] = option.split('=', 2).map((part) => part.trim());
          const group = (product.choiceGroups || []).find((entry) => String(entry.name || '').toLowerCase() === groupName.toLowerCase());
          const labels = (labelsText || '').split('+').map((label) => label.trim()).filter(Boolean);
          if (!group || labels.length < Number(group?.minSelections || 0) || labels.length > Number(group?.maxSelections || 1)) return `Please choose ${group?.minSelections || 1} to ${group?.maxSelections || 1} options for ${groupName}. Available: ${(group?.options || []).map((entry) => entry.label).join(', ')}.`;
          if (!labels.every((label) => group.options.some((entry) => String(entry.label).toLowerCase() === label.toLowerCase()))) return `One of those ${groupName} choices is unavailable. Options: ${group.options.map((entry) => entry.label).join(', ')}.`;
          optionNote = `Group: ${groupName}=${labels.join(', ')}`;
        } else if (option) {
          const allowedChoices = [...(Array.isArray(product.options) ? product.options : []), ...(Array.isArray(product.flavorNotes) ? product.flavorNotes : [])];
          if (!allowedChoices.some((entry) => String(entry).split('(')[0].trim().toLowerCase() === option.toLowerCase())) return `I couldn't find the option “${option}” for ${cleanString(product.name, 80)}. Available choices: ${allowedChoices.join(', ') || 'none'}.`;
          optionNote = `Option: ${option}`;
        }
        const specialNotes = [size ? `Size: ${size.label}` : '', optionNote].filter(Boolean).join(' · ');
        let authoritativePrice;
        try { authoritativePrice = getAuthoritativePrice(product, specialNotes); } catch (error) { return error.message; }
        items.push({ id: product.id, catalog: product.catalog, name: cleanString(product.name, 150), price: authoritativePrice, quantity, ...(size ? { sizeLabel: size.label } : {}), ...(specialNotes ? { specialNotes } : {}) });
      }
      if (!items.length) return "Please send at least one item name and quantity, for example: Cappuccino x2.";
      next.items = items; next.step = "name"; await saveWhatsAppSession(ref, next, lastInboundAtMs); return "What name should I put on the order?";
    }
    if (session.step === "name") { next.name = cleanString(message, 120); next.step = "email"; await saveWhatsAppSession(ref, next, lastInboundAtMs); return "What email address should Paystack send your payment receipt to?"; }
    if (session.step === "email") { const email = cleanString(message, 160).toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(email)) return "Please enter a valid email address for the payment receipt."; next.email = email; next.step = "date"; await saveWhatsAppSession(ref, next, lastInboundAtMs); return "What date will you visit? Please use YYYY-MM-DD."; }
    if (session.step === "date") { if (!isValidVisitDate(message)) return "Please enter a future date as YYYY-MM-DD."; next.date = message; next.step = "time"; await saveWhatsAppSession(ref, next, lastInboundAtMs); return "What time should the order be ready? Please use 24-hour time, such as 09:30."; }
    if (session.step === "time") {
      if (!isValidVisitTime(message)) return "Please enter the time as HH:MM, such as 09:30.";
      next.time = message; next.step = "fulfillment"; await saveWhatsAppSession(ref, next, lastInboundAtMs); return "Will you collect, dine in, or have it delivered? Reply *pickup*, *dine in*, or *delivery*.";
    }
    if (session.step === "fulfillment") {
      const fulfillment = normalized.includes("dine") ? "dine-in" : normalized.includes("deliver") ? "delivery" : normalized.includes("pickup") || normalized.includes("collect") ? "pickup" : "";
      if (!fulfillment) return "Please reply *pickup*, *dine in*, or *delivery*.";
      next.fulfillment = fulfillment;
      if (fulfillment === "dine-in") { next.step = "guests"; await saveWhatsAppSession(ref, next, lastInboundAtMs); return "How many guests are dining in with this order?"; }
      if (fulfillment === "delivery") { next.step = "deliveryAddress"; await saveWhatsAppSession(ref, next, lastInboundAtMs); return "Please send the full delivery address. Delivery fee will be confirmed separately."; }
      next.guests = 1;
      next.step = "payment";
      await saveWhatsAppSession(ref, next, lastInboundAtMs);
    }
    if (session.step === "guests") {
      const guests = Number(message);
      if (!Number.isInteger(guests) || guests < 1 || guests > 20) return "Please enter a guest count from 1 to 20.";
      next.fulfillment = "dine-in"; next.guests = guests; next.step = "payment"; await saveWhatsAppSession(ref, next, lastInboundAtMs);
    }
    if (session.step === "deliveryAddress") {
      const deliveryAddress = cleanString(message, 500);
      if (deliveryAddress.length < 8) return "Please send a complete delivery address.";
      next.fulfillment = "delivery"; next.deliveryAddress = deliveryAddress; next.guests = 1; next.step = "payment"; await saveWhatsAppSession(ref, next, lastInboundAtMs);
    }
    if (["fulfillment", "guests", "deliveryAddress", "payment"].includes(session.step)) {
      const fulfillment = next.fulfillment || session.fulfillment || "pickup";
      const deliveryAddress = next.deliveryAddress || session.deliveryAddress || "";
      if (!PAYSTACK_SECRET_KEY()) return "Online ordering is not quite ready yet. Please call Life Café to order, or try again later.";
      const totalCents = Math.round(session.items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100);
      const reference = `life_${crypto.randomUUID()}`;
      const orderRef = firestore.collection("menuOrders").doc();
      const initResponse = await fetch("https://api.paystack.co/transaction/initialize", { method: "POST", headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY()}`, "Content-Type": "application/json" }, body: JSON.stringify({ email: session.email, amount: totalCents, currency: "ZAR", reference, callback_url: PAYSTACK_CALLBACK_URL(), metadata: { orderId: orderRef.id, customerName: session.name, phone } }), signal: AbortSignal.timeout(15000) });
      const payment = await initResponse.json().catch(() => ({}));
      if (!initResponse.ok || !payment.status || !payment.data?.authorization_url) return "I couldn't start your secure payment just now. Your cart is saved in this chat; please try again in a few minutes or message *cancel* to restart.";
      const customerUid = await getLinkedCafeUid(phone);
      try {
        var queue = await reserveInventoryAndCreateOrder(orderRef, session.items, { customerName: cleanString(session.name, 120), email: session.email, phone, notes: "Guest order via WhatsApp", items: session.items, estimatedTotal: totalCents / 100, paymentStatus: "pending", paymentReference: reference, paymentAuthorizationUrl: payment.data.authorization_url, paymentLinkCreatedAtMs: Date.now(), fulfillment, ...(deliveryAddress ? { deliveryAddress } : {}), arrivalDate: session.date, arrivalTime: session.time, guests: next.guests || session.guests || 1, source: "whatsapp", customerUid, ownerType: customerUid ? "account" : "guest", whatsappLastInboundAtMs: lastInboundAtMs, createdAt: admin.firestore.FieldValue.serverTimestamp() });
      } catch (error) {
        if (error instanceof HttpsError && error.code === "failed-precondition") return error.message;
        throw error;
      }
      let waiterMessage = "";
      if (fulfillment === "dine-in") { const booking = await createTableReservationWithWaiter({ name: cleanString(session.name, 120), email: session.email, phone, eventDate: session.date, eventTime: session.time, guests: next.guests || session.guests || 1, eventType: "Dine-in Order Reservation", notes: `Table reserved for order ${orderRef.id}.`, menuOrderId: orderRef.id, selectedPlatters: [], status: "pending", source: "whatsapp_order", customerUid, ownerType: customerUid ? "account" : "guest", whatsappLastInboundAtMs: lastInboundAtMs, createdAt: admin.firestore.FieldValue.serverTimestamp() }); await orderRef.set({ tableReservationId: booking.bookingId, tableId: booking.tableId, tableName: booking.tableName, assignedWaiterName: booking.assignedWaiterName }, { merge: true }); waiterMessage = ` Table ${booking.tableName} is assigned.` + (booking.assignedWaiterName ? ` Your waiter is ${booking.assignedWaiterName}.` : " Life Café will assign your waiter."); }
      await ref.delete();
      return `Your order ${queue.queueNumber} total is R${(totalCents / 100).toFixed(2)}. Pay securely here: ${payment.data.authorization_url}\n\nWe’ll confirm your order once payment is received.${waiterMessage}`;
    }
  }
  await ref.delete().catch(() => {});
  return "Let's start again. Reply *book* for a table or *order* for meals.";
}
