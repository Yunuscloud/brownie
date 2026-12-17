import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { updateOrderPaymentByMerchantOid } from "@/lib/firestoreService";

/**
 * PayTR Bildirim URL (Callback)
 * PayTR ödeme sonucunu POST application/x-www-form-urlencoded olarak gönderir.
 * Doğrulama başarılı olduğunda yanıt gövdesi tam olarak "OK" olmalıdır.
 */
export async function POST(request: NextRequest) {
  try {
    const merchantKey = process.env.PAYTR_MERCHANT_KEY?.trim();
    const merchantSalt = process.env.PAYTR_MERCHANT_SALT?.trim();

    if (!merchantKey || !merchantSalt) {
      return new NextResponse("PAYTR_NOT_CONFIGURED", { status: 500 });
    }

    const formData = await request.formData();
    const merchantOid = String(formData.get("merchant_oid") || "");
    const status = String(formData.get("status") || "");
    const totalAmount = String(formData.get("total_amount") || "");
    const receivedHash = String(formData.get("hash") || "");

    if (!merchantOid || !status || !totalAmount || !receivedHash) {
      return new NextResponse("MISSING_PARAMS", { status: 400 });
    }

    // PayTR callback hash verification
    const expectedHash = crypto
      .createHmac("sha256", merchantKey)
      .update(`${merchantOid}${merchantSalt}${status}${totalAmount}`)
      .digest("base64");

    const expectedBuf = Buffer.from(expectedHash);
    const receivedBuf = Buffer.from(receivedHash);

    if (
      expectedBuf.length !== receivedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, receivedBuf)
    ) {
      console.error("PayTR callback invalid hash for:", merchantOid);
      return new NextResponse("PAYTR notification failed: bad hash", {
        status: 400,
      });
    }

    if (status === "success") {
      await updateOrderPaymentByMerchantOid(merchantOid, "paid");
    } else {
      await updateOrderPaymentByMerchantOid(merchantOid, "failed");
    }

    return new NextResponse("OK", {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  } catch (error) {
    console.error("PayTR callback error:", error);
    return new NextResponse("CALLBACK_ERROR", { status: 500 });
  }
}
