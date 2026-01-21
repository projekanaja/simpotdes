/**
 * API Route: Search village boundary from OpenStreetMap
 * GET /api/boundary/search?q=Bunut+Baok&district=Lombok+Tengah
 */

import { NextRequest, NextResponse } from "next/server";
import { fetchVillageBoundary, searchLocationBoundary } from "@/services/osm-boundary-service";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get("q");
  const district = searchParams.get("district");

  if (!query) {
    return NextResponse.json(
      { error: "Missing query parameter 'q'" },
      { status: 400 }
    );
  }

  try {
    // If district is provided, use specific village search
    if (district) {
      const result = await fetchVillageBoundary(query, district);
      
      if (!result) {
        return NextResponse.json(
          { error: `No boundary found for: ${query}` },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        data: {
          name: result.name,
          displayName: result.display_name,
          lat: parseFloat(result.lat),
          lon: parseFloat(result.lon),
          boundingBox: result.boundingbox.map(Number),
          geometry: result.geojson,
        },
      });
    }

    // General search - returns multiple results
    const results = await searchLocationBoundary(`${query}, Lombok, NTB, Indonesia`);

    return NextResponse.json({
      success: true,
      data: results.map((r) => ({
        placeId: r.place_id,
        osmId: r.osm_id,
        name: r.name,
        displayName: r.display_name,
        lat: parseFloat(r.lat),
        lon: parseFloat(r.lon),
        type: r.type,
        boundingBox: r.boundingbox.map(Number),
        hasGeometry: !!r.geojson,
        geometry: r.geojson,
      })),
    });
  } catch (error) {
    console.error("Boundary search error:", error);
    return NextResponse.json(
      { error: "Failed to fetch boundary data" },
      { status: 500 }
    );
  }
}
