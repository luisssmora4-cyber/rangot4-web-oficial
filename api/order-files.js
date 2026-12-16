import { orderFilesHandler } from "../server/order-files.mjs";
export default function handler(req,res) { return orderFilesHandler(req,res,false); }
