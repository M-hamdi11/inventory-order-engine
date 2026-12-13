"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = handler;
require("dotenv/config");
const app_1 = __importDefault(require("../src/app"));
const db_connection_1 = require("../src/config/db/db_connection");
async function handler(req, res) {
    try {
        await (0, db_connection_1.connectDB)();
        return (0, app_1.default)(req, res);
    }
    catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: "Database connection failed" });
    }
}
