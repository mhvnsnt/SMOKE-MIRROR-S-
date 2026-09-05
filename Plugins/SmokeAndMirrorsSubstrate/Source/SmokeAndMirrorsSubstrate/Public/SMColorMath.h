// Copyright Smoke & Mirrors.
//
// PURE COLOUR MATH — no UE dependency, deliberately.
//
// Law 8 requires that a puzzle resolve identically on the lowest supported
// Android tier and on a desktop with every feature enabled. Maths that decides
// a gameplay outcome therefore may not live behind engine types that vary, and
// it must be testable without an engine.
//
// This header compiles with a plain C++17 compiler, which is what lets
// tools/cpp-parity verify it numerically against the JavaScript reference in
// src/substrate/color.js on every CI run — years before a UE 5.3 machine is
// available. If the two ever disagree, the JavaScript is authoritative: it is
// the implementation the substrate tests exercise.

#pragma once

#include <cmath>
#include <cstdint>

namespace SM
{
	/** Linear, unbounded above 1.0 — that is how an emitter exceeds display white. */
	struct FLin
	{
		double R = 0.0, G = 0.0, B = 0.0;
	};

	struct FLab
	{
		double L = 0.0, A = 0.0, B = 0.0;
	};

	inline double SrgbToLinear(double C)
	{
		return C <= 0.04045 ? C / 12.92 : std::pow((C + 0.055) / 1.055, 2.4);
	}

	inline double LinearToSrgb(double C)
	{
		return C <= 0.0031308 ? C * 12.92 : 1.055 * std::pow(C, 1.0 / 2.4) - 0.055;
	}

	inline double Luminance(const FLin& C)
	{
		return 0.2126 * C.R + 0.7152 * C.G + 0.0722 * C.B;
	}

	/**
	 * Oklab. The right space for "slightly deeper than the anchor" without hue
	 * drift, and the space the blue escalation is interpolated in.
	 *
	 * NOTE THE CUBE ROOT. std::cbrt, never std::pow(x, 1.0/3.0): the LMS terms
	 * can be negative for saturated inputs, and pow() with a fractional
	 * exponent and a negative base is NaN. That distinction is the difference
	 * between a working perceptual space and one that silently produces black.
	 */
	inline FLab LinearToOklab(const FLin& C)
	{
		const double l = std::cbrt(0.4122214708 * C.R + 0.5363325363 * C.G + 0.0514459929 * C.B);
		const double m = std::cbrt(0.2119034982 * C.R + 0.6806995451 * C.G + 0.1073969566 * C.B);
		const double s = std::cbrt(0.0883024619 * C.R + 0.2817188376 * C.G + 0.6299787005 * C.B);

		return FLab{
			0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
			1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
			0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s };
	}

	inline FLin OklabToLinear(const FLab& Lab)
	{
		const double l0 = Lab.L + 0.3963377774 * Lab.A + 0.2158037573 * Lab.B;
		const double m0 = Lab.L - 0.1055613458 * Lab.A - 0.0638541728 * Lab.B;
		const double s0 = Lab.L - 0.0894841775 * Lab.A - 1.2914855480 * Lab.B;

		const double l = l0 * l0 * l0;
		const double m = m0 * m0 * m0;
		const double s = s0 * s0 * s0;

		return FLin{
			 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
			-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
			-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s };
	}

	/** The escalation operator. #081052 -> #4000FF is Toward(anchor, anchor, t). */
	inline FLin TowardOklab(const FLin& From, const FLin& To, double T)
	{
		const FLab A = LinearToOklab(From);
		const FLab B = LinearToOklab(To);
		return OklabToLinear(FLab{ A.L + (B.L - A.L) * T, A.A + (B.A - A.A) * T, A.B + (B.B - A.B) * T });
	}

	/**
	 * Planckian locus approximation. A heated material EMITS; nobody assigns it
	 * a colour, and this is the function that makes that true.
	 */
	inline FLin TemperatureToLinear(double Kelvin)
	{
		const double T = Kelvin < 1000.0 ? 1000.0 : (Kelvin > 20000.0 ? 20000.0 : Kelvin);
		const double t = 1000.0 / T;

		double x;
		if (T < 4000.0)
		{
			x = -0.2661239 * t * t * t - 0.2343589 * t * t + 0.8776956 * t + 0.179910;
		}
		else
		{
			x = -3.0258469 * t * t * t + 2.1070379 * t * t + 0.2226347 * t + 0.240390;
		}

		double y;
		if (T < 2222.0)
		{
			y = -1.1063814 * x * x * x - 1.34811020 * x * x + 2.18555832 * x - 0.20219683;
		}
		else if (T < 4000.0)
		{
			y = -0.9549476 * x * x * x - 1.37418593 * x * x + 2.09137015 * x - 0.16748867;
		}
		else
		{
			y = 3.0817580 * x * x * x - 5.87338670 * x * x + 3.75112997 * x - 0.37001483;
		}

		const double Y = 1.0;
		const double X = (x / y) * Y;
		const double Z = ((1.0 - x - y) / y) * Y;

		FLin Lin{
			 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z,
			-0.9692660 * X + 1.8760108 * Y + 0.0415560 * Z,
			 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z };

		double Peak = Lin.R > Lin.G ? Lin.R : Lin.G;
		if (Lin.B > Peak) Peak = Lin.B;
		if (Peak < 1e-6) Peak = 1e-6;

		return FLin{
			(Lin.R < 0.0 ? 0.0 : Lin.R) / Peak,
			(Lin.G < 0.0 ? 0.0 : Lin.G) / Peak,
			(Lin.B < 0.0 ? 0.0 : Lin.B) / Peak };
	}

	/**
	 * "#RRGGBB" / "RRGGBB", case-insensitive, explicit sRGB -> linear.
	 * Returns false on invalid input so the caller can emit the defined
	 * fallback and a warning — never a crash, never a silent black.
	 */
	inline bool HexToLinear(const char* Hex, FLin& Out)
	{
		if (!Hex) return false;
		if (*Hex == '#') ++Hex;

		int n = 0;
		while (Hex[n]) ++n;
		if (n != 6 && n != 8) return false;

		auto Nib = [](char c, int& v) -> bool
		{
			if (c >= '0' && c <= '9') { v = c - '0'; return true; }
			if (c >= 'a' && c <= 'f') { v = c - 'a' + 10; return true; }
			if (c >= 'A' && c <= 'F') { v = c - 'A' + 10; return true; }
			return false;
		};

		double ch[4] = { 0, 0, 0, 1 };
		for (int i = 0; i < n / 2; ++i)
		{
			int hi = 0, lo = 0;
			if (!Nib(Hex[i * 2], hi) || !Nib(Hex[i * 2 + 1], lo)) return false;
			ch[i] = (hi * 16 + lo) / 255.0;
		}

		Out = FLin{ SrgbToLinear(ch[0]), SrgbToLinear(ch[1]), SrgbToLinear(ch[2]) };
		return true;
	}

	/** Round-trips back to the authoring language for logs and comparison. */
	inline void LinearToHex(const FLin& C, char* Out8)
	{
		const char* Digits = "0123456789abcdef";
		const double V[3] = { C.R, C.G, C.B };
		Out8[0] = '#';
		for (int i = 0; i < 3; ++i)
		{
			double c = V[i] < 0.0 ? 0.0 : (V[i] > 1.0 ? 1.0 : V[i]);
			int b = (int)(LinearToSrgb(c) * 255.0 + 0.5);
			if (b < 0) b = 0; if (b > 255) b = 255;
			Out8[1 + i * 2] = Digits[b >> 4];
			Out8[2 + i * 2] = Digits[b & 15];
		}
		Out8[7] = '\0';
	}
}
