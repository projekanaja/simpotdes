/**
 * API Route: Get place details by place ID
 * GET /api/geocode/place?placeId=ChIJ...
 */

import { NextRequest, NextResponse } from "next/server";
import { getPlaceDetails } from "@/services/google-maps-service";

export async function GET(request: NextRequest) {
  const placeId = request.nextUrl.searchParams.get("placeId");

  if (!placeId) {
    return NextResponse.json(
      { error: "Missing 'placeId' parameter" },
      { status: 400 }
    );
  }

  try {
    const result = await getPlaceDetails(placeId);

    if (!result) {
      return NextResponse.json(
        { error: `Place not found: ${placeId}` },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error("Place details API error:", error);
    return NextResponse.json(
      { error: "Failed to get place details" },
      { status: 500 }
    );
  }
}
