export type AuthMode = "login" | "signup";

const AUTH_EVENT = "cora-auth-open";

export function openAuth(mode: AuthMode = "login") {
  window.dispatchEvent(new CustomEvent<AuthMode>(AUTH_EVENT, { detail: mode }));
}

export function subscribeAuthOpen(callback: (mode: AuthMode) => void) {
  const handler = (e: Event) => callback((e as CustomEvent<AuthMode>).detail ?? "login");
  window.addEventListener(AUTH_EVENT, handler);
  return () => window.removeEventListener(AUTH_EVENT, handler);
}

const NEW_COLLECTION_EVENT = "cora-new-collection";

export function openNewCollection() {
  window.dispatchEvent(new Event(NEW_COLLECTION_EVENT));
}

export function subscribeNewCollection(callback: () => void) {
  window.addEventListener(NEW_COLLECTION_EVENT, callback);
  return () => window.removeEventListener(NEW_COLLECTION_EVENT, callback);
}

const SAVE_TO_EVENT = "cora-save-to";

export function openSaveTo(productId: number) {
  window.dispatchEvent(new CustomEvent<number>(SAVE_TO_EVENT, { detail: productId }));
}

export function subscribeSaveTo(callback: (productId: number) => void) {
  const handler = (e: Event) => callback((e as CustomEvent<number>).detail);
  window.addEventListener(SAVE_TO_EVENT, handler);
  return () => window.removeEventListener(SAVE_TO_EVENT, handler);
}

const MENU_EVENT = "cora-menu-open";

export function openMenu() {
  window.dispatchEvent(new Event(MENU_EVENT));
}

export function subscribeMenuOpen(callback: () => void) {
  window.addEventListener(MENU_EVENT, callback);
  return () => window.removeEventListener(MENU_EVENT, callback);
}

const NEW_PRODUCT_EVENT = "cora-new-product";

export function openNewProduct() {
  window.dispatchEvent(new Event(NEW_PRODUCT_EVENT));
}

export function subscribeNewProduct(callback: () => void) {
  window.addEventListener(NEW_PRODUCT_EVENT, callback);
  return () => window.removeEventListener(NEW_PRODUCT_EVENT, callback);
}

const EDIT_PRODUCT_EVENT = "cora-edit-product";

export function openEditProduct(productId: number) {
  window.dispatchEvent(new CustomEvent<number>(EDIT_PRODUCT_EVENT, { detail: productId }));
}

export function subscribeEditProduct(callback: (productId: number) => void) {
  const handler = (e: Event) => callback((e as CustomEvent<number>).detail);
  window.addEventListener(EDIT_PRODUCT_EVENT, handler);
  return () => window.removeEventListener(EDIT_PRODUCT_EVENT, handler);
}