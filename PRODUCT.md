# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

José and his wife use this private household finance app as equal members of one shared household. Each transaction records whether it belongs to José, his wife, or both.

## Product Purpose

Track the couple's income, expenses, accounts, and debts so they can understand monthly cash flow, identify avoidable spending, and plan a car purchase using their real financial numbers.

## Positioning

A private shared finance space for two that connects day-to-day household records with concrete plans such as buying a car.

## Capabilities and Constraints

- Phase 1 foundations include Supabase authentication with required TOTP, household setup and one-time member invitations, row-level security, categories, accounts, manual income and expense entries, and a basic dashboard.
- Financial data belongs to a household; access is limited to its members.
- Public sign-up stays disabled in production. The app is intended for exactly two users.
- The interface and user-facing errors are in Brazilian Portuguese; code and database identifiers are in English.
- Financial data is sensitive. Never expose secrets, service-role keys, full card numbers, CVV, or CPF. Monetary values use `numeric(12,2)`.
- The product is a web PWA built with Next.js, TypeScript, Tailwind CSS, shadcn/ui, and Supabase, with Vercel hosting.

## Brand Commitments

The product name is “Finanças a Dois.” Existing interface copy uses a calm, direct, supportive tone. User-facing content stays in Brazilian Portuguese.

## Evidence on Hand

`docs/Requisitos.md` is the product requirements source. No real household transaction data, testimonials, or external product claims are provided; do not invent them.

## Product Principles

- Protect household financial privacy before adding convenience features.
- Give both household members a shared, accurate view of their finances.
- Base advice and planning on recorded financial data, not generic assumptions.
- Keep the two-person household workflow clear and practical on mobile.
