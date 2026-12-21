import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";
import {
  doc,
  getDoc,
  setDoc,
  writeBatch,
  serverTimestamp,
  setLogLevel,
} from "firebase/firestore";
import { readFileSync } from "node:fs";
setLogLevel("silent");
const env = await initializeTestEnvironment({
  projectId: "demo-lamsa",
  firestore: {
    host: "127.0.0.1",
    port: 8181,
    rules: readFileSync("firebase/firestore.rules", "utf8"),
  },
});
try {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore();
    for (const id of ["shop-a", "shop-b"])
      await setDoc(doc(db, "tenants", id), { active: true });
    await setDoc(doc(db, "users/admin"), { active: true, role: "owner" });
    await setDoc(doc(db, "users/manager"), {
      active: true,
      role: "manager",
      tenantId: "shop-a",
    });
  });
  const owner = env.authenticatedContext("admin").firestore(),
    mgr = env.authenticatedContext("manager").firestore(),
    guest = env.unauthenticatedContext().firestore();
  const a = "tenants/shop-a/",
    live = a + "branding/published",
    draft = a + "branding/draft",
    feature = a + "settings/features";
  const coffee = {
    templateId: "coffee",
    version: 1,
    radius: 14,
    primary: "#aabbcc",
    background: "#ffffff",
  };
  await assertFails(setDoc(doc(guest, "users/no"), { role: "owner" }));
  await assertFails(
    setDoc(doc(mgr, "users/manager"), { active: true, role: "owner" }),
  );
  await assertSucceeds(setDoc(doc(owner, live), coffee));
  await assertSucceeds(getDoc(doc(guest, live)));
  await assertSucceeds(setDoc(doc(mgr, draft), coffee));
  await assertFails(getDoc(doc(guest, draft)));
  await assertFails(getDoc(doc(mgr, "tenants/shop-b/branding/draft")));
  await assertFails(
    setDoc(doc(mgr, "tenants/shop-b/branding/published"), coffee),
  );
  await assertFails(
    setDoc(doc(mgr, live), { ...coffee, templateId: "luxury" }),
  );
  await assertFails(setDoc(doc(mgr, live), { ...coffee, version: 2 }));
  await assertFails(
    setDoc(doc(owner, live), { ...coffee, primary: "invalid" }),
  );
  await assertFails(setDoc(doc(guest, live), coffee));
  await assertFails(setDoc(doc(mgr, "templates/coffee"), coffee));
  const tx = writeBatch(mgr),
    target = { ...coffee, radius: 21 };
  tx.set(doc(mgr, a + "branding/previous"), coffee);
  tx.set(doc(mgr, live), target);
  tx.delete(doc(mgr, draft));
  tx.set(doc(mgr, a + "designLog/first"), {
    uid: "manager",
    key: "published",
    old: coffee,
    target,
    at: serverTimestamp(),
  });
  await assertSucceeds(tx.commit());
  await assertFails(
    setDoc(doc(mgr, a + "branding/previous"), {
      ...coffee,
      templateId: "juice",
    }),
  );
  await assertFails(
    setDoc(doc(owner, live), { ...coffee, base: "missing", baseVersion: 1 }),
  );
  const preset = { ...coffee, base: "special", baseVersion: 1 };
  await assertSucceeds(
    setDoc(doc(owner, "templates/special"), { active: true, design: preset }),
  );
  await assertSucceeds(setDoc(doc(owner, live), preset));
  await assertFails(setDoc(doc(mgr, live), { ...preset, baseVersion: 2 }));
  const payload = {
    customerName: "test",
    location: "A",
    orderType: "test",
    items: [{ qty: 1 }],
    total: 20,
    status: "new",
    source: "whatsapp",
    createdAt: serverTimestamp(),
  };
  await assertSucceeds(setDoc(doc(guest, a + "orders/old"), payload));
  await assertFails(setDoc(doc(mgr, feature), { onlineOrders: true }));
  await assertSucceeds(setDoc(doc(owner, feature), { onlineOrders: false }));
  await assertFails(setDoc(doc(guest, a + "orders/off"), payload));
  await assertSucceeds(setDoc(doc(owner, feature), { onlineOrders: true }));
  await assertSucceeds(setDoc(doc(guest, a + "orders/on"), payload));
  await assertSucceeds(setDoc(doc(owner, "tenants/shop-a"), { active: false }));
  await assertFails(getDoc(doc(guest, live)));
  console.log(
    "PASS Firestore: owner, manager, public menu, branding, orders and tenant boundaries",
  );
} finally {
  await env.cleanup();
}
