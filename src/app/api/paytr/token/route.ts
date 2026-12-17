import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { CartItem } from "@/types";

interface PayTRTokenRequestBody {
  merchantOid: string;
  email: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  totalAmount: number; // TL
  items: CartItem[];
}

export async function POST(request: NextRequest) {
  try {
    const merchantId = process.env.PAYTR_MERCHANT_ID?.trim();
    const merchantKey = process.env.PAYTR_MERCHANT_KEY?.trim();
    const merchantSalt = process.env.PAYTR_MERCHANT_SALT?.trim();
    const testMode = process.env.PAYTR_TEST_MODE === "1" ? "1" : "0";

    if (!merchantId || !merchantKey || !merchantSalt) {
      return NextResponse.json(
        {
          configured: false,
          error:
            "PayTR sanal POS anahtarları henüz yapılandırılmadı. Siparişinizi tek tıkla WhatsApp üzerinden güvenle tamamlayabilirsiniz.",
        },
        { status: 200 }
      );
    }

    const body = (await request.json()) as PayTRTokenRequestBody;

    if (
      !body.merchantOid ||
      !body.customerName ||
      !body.customerPhone ||
      !body.customerAddress ||
      !body.totalAmount ||
      !body.items?.length
    ) {
      return NextResponse.json(
        { configured: true, error: "Eksik sipariş veya müşteri bilgisi." },
        { status: 400 }
      );
    }

    const email = body.email?.trim() || "musteri@brownieluxury.com";
    const paymentAmount = Math.round(body.totalAmount * 100).toString(); // kuruş cinsinden
    const noInstallment = "0";
    const maxInstallment = "0";
    const currency = "TL";

    // PayTR user_basket format: base64(JSON.stringify([[productName, unitPriceStr, qty], ...]))
    const basketArray = body.items.map((item) => [
      item.title,
      item.price.toFixed(2),
      item.quantity,
    ]);
    const userBasket = Buffer.from(JSON.stringify(basketArray)).toString(
      "base64"
    );

    const forwardedFor = request.headers.get("x-forwarded-for");
    const userIp =
      forwardedFor?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "127.0.0.1";

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
      request.headers.get("origin") ||
      "http://localhost:3000";

    const merchantOkUrl = `${origin}/odeme/basarili?oid=${encodeURIComponent(
      body.merchantOid
    )}`;
    const merchantFailUrl = `${origin}/odeme/basarisiz?oid=${encodeURIComponent(
      body.merchantOid
    )}`;

    // PayTR HMAC-SHA256 Token Generation
    const hashStr = `${merchantId}${userIp}${body.merchantOid}${email}${paymentAmount}${userBasket}${noInstallment}${maxInstallment}${currency}${testMode}`;
    const paytrToken = crypto
      .createHmac("sha256", merchantKey)
      .update(hashStr + merchantSalt)
      .digest("base64");

    const params = new URLSearchParams({
      merchant_id: merchantId,
      user_ip: userIp,
      merchant_oid: body.merchantOid,
      email,
      payment_amount: paymentAmount,
      paytr_token: paytrToken,
      user_basket: userBasket,
      debug_on: testMode,
      no_installment: noInstallment,
      max_installment: maxInstallment,
      user_name: body.customerName,
      user_address: body.customerAddress,
      user_phone: body.customerPhone,
      merchant_ok_url: merchantOkUrl,
      merchant_fail_url: merchantFailUrl,
      timeout_limit: "30",
      currency,
      test_mode: testMode,
      lang: "tr",
    });

    const paytrRes = await fetch("https://www.paytr.com/odeme/api/get-token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const paytrJson = await paytrRes.json();

    if (paytrJson.status === "success" && paytrJson.token) {
      return NextResponse.json({
        configured: true,
        token: paytrJson.token,
        merchantOid: body.merchantOid,
      });
    }

    return NextResponse.json(
      {
        configured: true,
        error:
          paytrJson.reason ||
          "PayTR ödeme oturumu başlatılamadı. Lütfen tekrar deneyin veya WhatsApp ile sipariş verin.",
      },
      { status: 400 }
    );
  } catch (error) {
    console.error("PayTR token API error:", error);
    return NextResponse.json(
      {
        configured: true,
        error: "Ödeme bağlantısı oluşturulurken beklenmeyen bir hata oluştu.",
      },
      { status: 500 }
    );
  }
}
