const express = require("express");
const path = require("path");
const cors = require("cors");
const nodemailer = require("nodemailer");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: "*",
  })
);
app.use(express.json());

// Serve static frontend từ thư mục gốc của project
const publicDir = path.join(__dirname, "..");
app.use(express.static(publicDir));

// Route catch-all để serve index.html cho mọi route không phải API
// Sử dụng pattern hợp lệ cho Express 5.x
app.use((req, res, next) => {
  // Bỏ qua các route API
  if (req.path.startsWith("/api/")) {
    return next();
  }
  // Serve index.html cho các route khác
  res.sendFile(path.join(publicDir, "index.html"));
});

// Cấu hình transporter gửi email
// Cần cấu hình các biến môi trường sau trong file .env (cùng thư mục với index.js):
// EMAIL_HOST, EMAIL_PORT, EMAIL_SECURE, EMAIL_USER, EMAIL_PASS, EMAIL_TO
function createTransporter() {
  const {
    EMAIL_HOST,
    EMAIL_PORT,
    EMAIL_SECURE,
    EMAIL_USER,
    EMAIL_PASS,
  } = process.env;

  if (!EMAIL_HOST || !EMAIL_PORT || !EMAIL_USER || !EMAIL_PASS) {
    console.warn(
      "Thiếu cấu hình EMAIL_HOST/EMAIL_PORT/EMAIL_USER/EMAIL_PASS trong .env, sẽ chỉ log mà không gửi email."
    );
    return null;
  }

  return nodemailer.createTransport({
    host: EMAIL_HOST,
    port: Number(EMAIL_PORT),
    secure: EMAIL_SECURE === "true",
    auth: {
      user: EMAIL_USER,
      pass: EMAIL_PASS,
    },
  });
}

const mailTransporter = createTransporter();

// Endpoint Phase 2: nhận sự kiện bấm nút "Tôi nhận quà Valentine"
app.post("/api/notify-click", (req, res) => {
  const { recipientName, senderName, time } = req.body || {};

  console.log("Valentine gift claimed:", {
    recipientName,
    senderName,
    time,
  });

  const toAddress = process.env.EMAIL_TO || process.env.EMAIL_USER;

  if (!mailTransporter || !toAddress) {
    console.log(
      "Không có cấu hình email đầy đủ, chỉ log sự kiện mà không gửi email."
    );
    return res.json({ ok: true, emailed: false });
  }

  const subject =
    "Người ấy vừa bấm nút 'Tôi nhận quà Valentine' ❤️";

  const formattedTime = time ? new Date(time).toLocaleString() : "Không rõ";

  const textBody = `
Người nhận: ${recipientName || "Không ghi tên"}
Người gửi: ${senderName || "Không ghi tên"}
Thời điểm bấm nút: ${formattedTime}

Nút "Tôi nhận quà Valentine" trên trang đã được bấm.
Bạn có thể coi đây là tín hiệu: quà và lời chúc đã được nhận rồi. 💌
`.trim();

  const htmlBody = `
    <h2>Valentine đã được nhận 💖</h2>
    <p><strong>Người nhận:</strong> ${recipientName || "Không ghi tên"}</p>
    <p><strong>Người gửi:</strong> ${senderName || "Không ghi tên"}</p>
    <p><strong>Thời điểm bấm nút:</strong> ${formattedTime}</p>
    <p>Nút <em>"Tôi nhận quà Valentine"</em> trên trang đã được bấm.</p>
    <p style="margin-top:12px;">Coi như quà và lời chúc đã đến nơi rồi nhé. 💌</p>
  `;

  mailTransporter.sendMail(
    {
      from: process.env.EMAIL_USER,
      to: toAddress,
      subject,
      text: textBody,
      html: htmlBody,
    },
    (err, info) => {
      if (err) {
        console.error("Gửi email thất bại:", err);
        return res.status(500).json({ ok: false, error: "email_failed" });
      }
      console.log("Đã gửi email thông báo:", info.messageId);
      return res.json({ ok: true, emailed: true });
    }
  );
});

// Export app cho Vercel serverless functions
module.exports = app;

// Chỉ chạy server khi không phải trên Vercel (local development)
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Valentine server đang chạy tại http://localhost:${PORT}`);
  });
}

