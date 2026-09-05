// Emits the C++ result for a fixed set of colour-maths cases as JSON on stdout.
// tools/cpp-parity/run.mjs compiles this, runs it, and compares every value
// against src/substrate/color.js. No UE headers: this is the UE-free maths the
// engine module delegates to.

#include "../../Plugins/SmokeAndMirrorsSubstrate/Source/SmokeAndMirrorsSubstrate/Public/SMColorMath.h"

#include <cstdio>
#include <string>

using namespace SM;

static void Emit(const char* Key, const FLin& C, bool& First)
{
	char hex[9];
	LinearToHex(C, hex);
	std::printf("%s\n  \"%s\": {\"linear\": [%.12f, %.12f, %.12f], \"hex\": \"%s\"}",
		First ? "" : ",", Key, C.R, C.G, C.B, hex);
	First = false;
}

int main()
{
	bool First = true;
	std::printf("{");

	// The four anchors (Law 14). If any of these drifts, the engine has stopped
	// agreeing with the value the owner specified.
	const char* Anchors[4][2] = {
		{ "anchor.DeepBlue",  "#081052" },
		{ "anchor.NeonGreen", "#72FF18" },
		{ "anchor.RoyalBlue", "#4000FF" },
		{ "anchor.Amber",     "#FF8A00" },
	};
	FLin A[4];
	for (int i = 0; i < 4; ++i)
	{
		if (!HexToLinear(Anchors[i][1], A[i])) { std::printf("\n  \"error\": \"hex parse failed\"\n}\n"); return 1; }
		Emit(Anchors[i][0], A[i], First);
	}

	// The blue escalation, sampled along the continuous path.
	const double Ts[] = { 0.0, 0.137, 0.25, 0.45, 0.5, 0.75, 1.0 };
	for (double t : Ts)
	{
		char key[64];
		std::snprintf(key, sizeof(key), "escalation.%.3f", t);
		Emit(key, TowardOklab(A[0], A[2], t), First);
	}

	// Blackbody across the whole authored range.
	const double Ks[] = { 1000, 1500, 2000, 2222, 2500, 3000, 4000, 5000, 6500, 10000, 20000 };
	for (double k : Ks)
	{
		char key[64];
		std::snprintf(key, sizeof(key), "temperature.%.0f", k);
		Emit(key, TemperatureToLinear(k), First);
	}

	// Oklab round trip on a saturated colour — the case where pow() with a
	// negative base would produce NaN and cbrt does not.
	for (int i = 0; i < 4; ++i)
	{
		char key[64];
		std::snprintf(key, sizeof(key), "oklab_roundtrip.%d", i);
		Emit(key, OklabToLinear(LinearToOklab(A[i])), First);
	}

	std::printf("\n}\n");
	return 0;
}
