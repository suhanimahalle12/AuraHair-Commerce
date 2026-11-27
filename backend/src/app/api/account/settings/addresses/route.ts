import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";
import { connectDb } from "@backend/lib/db";
import { jsonError, parseBody, withErrorHandling } from "@/lib/api";
import { UserModel } from "@backend/models";
import type { Address } from "@backend/models/common";
import { addressSchema } from "@/lib/validation/checkout";
import { z } from "zod";

export const dynamic = "force-dynamic";

// Saved addresses carry a default flag; the shared checkout schema does not.
const savedAddressSchema = addressSchema.extend({ isDefault: z.boolean().optional() });

const addressActionSchema = z.object({
  action: z.enum(["add", "edit", "delete", "set_default"]),
  index: z.number().optional(),
  address: savedAddressSchema.optional(),
});

export const POST = withErrorHandling("account/settings/addresses", async (request: Request) => {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return jsonError(401, "unauthorized", "Please sign in to manage addresses.");
  }

  const { data, response: bad } = await parseBody(request, addressActionSchema);
  if (bad) return bad;

  await connectDb();
  const user = await UserModel.findById(session.user.id);
  if (!user) {
    return jsonError(404, "user_not_found", "User record not found.");
  }

  const addresses = user.addresses || [];

  switch (data.action) {
    case "add": {
      if (!data.address) return jsonError(400, "invalid_address", "Address data is required.");
      if (addresses.length >= 10) return jsonError(400, "limit_exceeded", "Maximum 10 addresses allowed.");
      
      const isFirst = addresses.length === 0;
      const newAddr: Address = {
        ...data.address,
        line2: data.address.line2 || undefined,
        country: data.address.country ?? "IN",
        isDefault: isFirst || !!data.address.isDefault,
      };

      if (newAddr.isDefault) {
        addresses.forEach((a) => (a.isDefault = false));
      }

      addresses.push(newAddr);
      break;
    }

    case "edit": {
      if (data.index === undefined || data.index < 0 || data.index >= addresses.length) {
        return jsonError(404, "not_found", "Address not found.");
      }
      if (!data.address) return jsonError(400, "invalid_address", "Address data is required.");
      const existing = addresses[data.index];
      if (!existing) return jsonError(404, "not_found", "Address not found.");

      if (data.address.isDefault) {
        addresses.forEach((a) => (a.isDefault = false));
      }

      addresses[data.index] = {
        ...data.address,
        line2: data.address.line2 || undefined,
        country: data.address.country ?? "IN",
        isDefault: data.address.isDefault ?? existing.isDefault,
      };
      break;
    }

    case "delete": {
      if (data.index === undefined || data.index < 0 || data.index >= addresses.length) {
        return jsonError(404, "not_found", "Address not found.");
      }

      const wasDefault = addresses[data.index]?.isDefault ?? false;
      addresses.splice(data.index, 1);

      const first = addresses[0];
      if (wasDefault && first) {
        first.isDefault = true;
      }
      break;
    }

    case "set_default": {
      if (data.index === undefined || data.index < 0 || data.index >= addresses.length) {
        return jsonError(404, "not_found", "Address not found.");
      }

      addresses.forEach((a, idx) => {
        a.isDefault = idx === data.index;
      });
      break;
    }
  }

  user.addresses = addresses;
  await user.save();

  return NextResponse.json({
    message: "Address updated successfully.",
    addresses: user.addresses,
  });
});
