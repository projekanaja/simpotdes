/**
 * API Route: Reverse geocode coordinates to address
 * GET /api/geocode/reverse?lat=-8.5833&lng=116.1167
 */

import { NextRequest, NextResponse } from "next/server";
import { reverseGeocode } from "@/services/google-maps-service";

export async function GET(request: NextRequest) {
  const lat = request.nextUrl.searchParams.get("lat");
  const lng = request.nextUrl.searchParams.get("lng");

  if (!lat || !lng) {
    return NextResponse.json(
      { error: "Missing 'lat' and/or 'lng' parameters" },
      { status: 400 }
    );
  }

  const latitude = parseFloat(lat);
  const longitude = parseFloat(lng);

  if (isNaN(latitude) || isNaN(longitude)) {
    return NextResponse.json(
      { error: "Invalid latitude or longitude" },
      { status: 400 }
    );
  }

  try {
    const result = await reverseGeocode(latitude, longitude);

    if (!result) {
      return NextResponse.json(
        { error: `No address found for coordinates: [${lat}, ${lng}]` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("Reverse geocoding API error:", error);
    return NextResponse.json(
      { error: "Reverse geocoding failed" },
      { status: 500 }
    );
  }
}
