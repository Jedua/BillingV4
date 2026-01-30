import jwt from "jsonwebtoken";
const secret = process.env.JWT_SECRET;
const token = jwt.sign(
  {
    sub: "Alpha123",
    tenantId: 1,
    scopes: ["billing:read", "billing:write"],
    role: "admin"
  },
  secret,
  { expiresIn: "1h" }
);