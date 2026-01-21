/**
 * API Route: Geocode address to coordinates
 * GET /api/geocode?address=Bunut+Baok
 */

import { NextRequest, NextResponse } from "next/server";
import { geocodeAddress } from "@/services/google-maps-service";

export async function GET(request: NextRequest) {
  const address = request.nextUrl.searchParams.get("address");

  if (!address) {
    return NextResponse.json(
      { error: "Missing 'address' parameter" },
      { status: 400 }
    );
  }

  try {
    const result = await geocodeAddress(address);

    if (!result) {
      return NextResponse.json(
        { error: `No results found for: ${address}` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("Geocoding API error:", error);
    return NextResponse.json(
      { error: "Geocoding failed" },
      { status: 500 }
    );
  }
}
