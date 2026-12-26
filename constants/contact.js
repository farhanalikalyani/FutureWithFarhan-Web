// Official FWF contact details. Every page reads them from here, so a change is
// made once. Leave a link empty ("") and nothing is shown for it.
export const CONTACT = {
  email: "farhanalikalyani@gmail.com",
  feedbackForm: "https://forms.gle/LX1C1WSnhNKMaoVc7",
  whatsappCommunity: "https://chat.whatsapp.com/JLDvdW1jLAIHpqahy4VPhj?s=cl&p=a&iam=2",
  // The announcements group has no invitation link yet. Add it here when it does.
  whatsappAnnouncements: "",
  // Where password reset and verification emails come from. Keep it equal to the sender in
  // Firebase console > Authentication > Templates > SMTP settings, because students search for this address.
  authEmailSender: "farhanalikalyani@gmail.com",
};

export const MAILTO = "mailto:" + CONTACT.email;

// For Gmail users: a search that also looks in Spam and Promotions. Empty for other mailboxes.
export const findAuthEmailUrl = (address) =>
  /@(gmail|googlemail)\.com$/i.test((address || "").trim())
    ? "https://mail.google.com/mail/#search/" + encodeURIComponent("in:anywhere from:" + CONTACT.authEmailSender)
    : "";
