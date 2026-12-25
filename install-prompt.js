// Browsers offer the install prompt once, often before the app has loaded, so it
// is kept here for utils/install.js.
window.addEventListener("beforeinstallprompt", function (e) {
  e.preventDefault();
  window.fwfInstallPrompt = e;
  window.dispatchEvent(new Event("fwf-install"));
});
