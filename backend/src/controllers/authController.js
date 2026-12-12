const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool } = require("../config/db");

exports.login = async (req, res, next) => {
  try {
    const email = String(
      req.body.email || ""
    )
      .trim()
      .toLowerCase();

    const password = String(
      req.body.password || ""
    );

    const [rows] = await pool.query(
      `
      SELECT
        a.password_hash,
        a.status AS account_status,
        s.id,
        s.name,
        s.email,
        s.executive_code,
        s.status
      FROM sales_panel_accounts a
      INNER JOIN sales_executives s
        ON s.id = a.sales_executive_id
      WHERE LOWER(a.email) = ?
      LIMIT 1
      `,
      [email]
    );

    const user = rows[0];

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (
      user.account_status !== "active" ||
      user.status !== "active"
    ) {
      return res.status(401).json({
        success: false,
        message: "Account is inactive",
      });
    }

    const match = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const accessToken = jwt.sign(
      {
        sub: String(user.id),
        email: user.email,
      },
      process.env.JWT_SECRET,
      {
        expiresIn:
          process.env.JWT_EXPIRES_IN || "8h",
      }
    );

    delete user.password_hash;

    return res.json({
      success: true,
      data: {
        accessToken,
        user,
      },
    });
  } catch (error) {
    console.error(
      "Sales Login Error:",
      error
    );

    next(error);
  }
};