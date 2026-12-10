/* FASHIONVERSE — shared registry. Modules register their API on window.FV so systems stay
 * decoupled and tests/debug tools can reach them. Imported first by src/boot.js. */
window.FV = window.FV || {};
export const FV = window.FV;
