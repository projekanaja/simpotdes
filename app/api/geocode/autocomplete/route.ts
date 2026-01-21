/**
 * API Route: Place autocomplete
 * GET /api/geocode/autocomplete?input=Bunut
 */

import { NextRequest, NextResponse } from "next/server";
import { searchPlaces } from "@/services/google-maps-service";

export async function GET(request: NextRequest) {
  const input = request.nextUrl.searchParams.get("input");

  if (!input) {
    return NextResponse.json(
      { error: "Missing 'input' parameter" },
      { status: 400 }
    );
  }

  if (input.length < 2) {
    return NextResponse.json({
      success: true,
      predictions: [],
    });
  }

  try {
    const predictions = await searchPlaces(input);

    return NextResponse.json({
      success: true,
      predictions,
    });
  } catch (error) {
    console.error("Autocomplete API error:", error);
    return NextResponse.json(
      { error: "Autocomplete failed" },
      { status: 500 }
    );
  }
}
