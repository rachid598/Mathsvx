import { describe, expect, it } from "vitest";
import { frLatexNumber, gcd, nearlyEqual, reduceFraction } from "./mathUtils";

describe("gcd", () => {
  it("calcule le PGCD, y compris avec des négatifs et zéro", () => {
    expect(gcd(12, 18)).toBe(6);
    expect(gcd(17, 5)).toBe(1);
    expect(gcd(-12, 18)).toBe(6);
    expect(gcd(0, 7)).toBe(7);
  });
});

describe("reduceFraction", () => {
  it("réduit et normalise le signe au numérateur", () => {
    expect(reduceFraction(6, 8)).toEqual({ num: 3, den: 4 });
    expect(reduceFraction(-6, 8)).toEqual({ num: -3, den: 4 });
    expect(reduceFraction(6, -8)).toEqual({ num: -3, den: 4 });
    expect(reduceFraction(7, 7)).toEqual({ num: 1, den: 1 });
  });

  it("rejette le dénominateur nul", () => {
    expect(() => reduceFraction(1, 0)).toThrow();
  });
});

describe("frLatexNumber", () => {
  it("formate à la française : virgule décimale, milliers séparés", () => {
    expect(frLatexNumber(5430000)).toBe("5\\,430\\,000");
    expect(frLatexNumber(0.00072)).toBe("0{,}00072");
    expect(frLatexNumber(-1.2)).toBe("-1{,}2");
    expect(frLatexNumber(45)).toBe("45");
  });
});

describe("nearlyEqual", () => {
  it("absorbe les erreurs IEEE 754 sans accepter de vraies différences", () => {
    expect(nearlyEqual(0.1 + 0.2, 0.3)).toBe(true);
    expect(nearlyEqual(40.5, 40.5)).toBe(true);
    expect(nearlyEqual(40.5, 40.6)).toBe(false);
  });
});
