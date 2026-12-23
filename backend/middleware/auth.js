const jwt = require("jsonwebtoken");

// Secretul vine doar din .env. Fără el, serverul nu pornește.
const { JWT_SECRET } = process.env;
if (!JWT_SECRET) {
  throw new Error("Lipsește JWT_SECRET din backend/.env");
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, error: "Token lipsă" });
  }

  try {
    const token = header.split(" ")[1];
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res
      .status(401)
      .json({ success: false, error: "Token invalid sau expirat" });
  }
}

function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== "admin") {
      return res.status(403).json({ success: false, error: "Acces interzis" });
    }
    next();
  });
}

// Pentru rutele publice care îi dau adminului mai multe date (chatbot-ul)
function isAdminRequest(req) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) return false;
  try {
    return jwt.verify(header.split(" ")[1], JWT_SECRET).role === "admin";
  } catch {
    return false;
  }
}

module.exports = { requireAuth, requireAdmin, isAdminRequest, JWT_SECRET };
