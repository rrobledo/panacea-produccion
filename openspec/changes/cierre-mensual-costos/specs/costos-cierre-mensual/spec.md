# Spec Delta

## Purpose
Cost any month with the values in force in that month, close a month to freeze each product's cost, and compare months, so that later corrections never rewrite past costs.

## ADDED Requirements

### Requirement: Costeo de un mes
The system SHALL compute a product's cost for a given month using that month's labour, indirect costs, depreciation and markups, the price of each insumo in force on the last day of the month (or today for the current month), and the version of each process in force on that date.

#### Scenario: Past month uses its insumo price
- **WHEN** an insumo had an approved price of 45,000 from 2026-10-01 and 48,000 from 2026-11-15, and October is open
- **THEN** a product cost for October SHALL use 45,000 and one for November SHALL use 48,000

#### Scenario: Past month uses its labour
- **WHEN** October's labour hourly cost is 10,000 and November's is 11,000
- **THEN** a product cost for October SHALL value labour at 10,000 per hour

### Requirement: Estado y cierre del mes
Each month SHALL be open until a user closes it. Closing a month SHALL store, for every enabled product, its raw materials, packaging, shrinkage, labour, indirect cost, factory cost, factory price, suggested store prices without and with IVA, the markups applied, the insumo breakdown and the pending items, together with who closed it and when. A month later than the current one SHALL NOT be closed.

#### Scenario: Close a month
- **WHEN** a user closes November
- **THEN** November SHALL be closed and have one stored cost per enabled product

#### Scenario: Close with pending items
- **WHEN** some products have pending items at closing time
- **THEN** the month SHALL close anyway, and the stored cost of those products SHALL keep their pending items

#### Scenario: Future month
- **WHEN** a user tries to close a month after the current one
- **THEN** the system SHALL reject it with a validation error

### Requirement: Mes cerrado congelado
The cost of a product for a closed month SHALL be its stored cost, regardless of later changes to prices, labour, indirect costs, markups, recipes or processes. The labour, indirect cost and parameter settings of a closed month SHALL be read-only.

#### Scenario: Later price correction
- **WHEN** November is closed and an insumo price vigente desde 2026-11-01 is approved afterwards
- **THEN** the product costs for November SHALL not change

#### Scenario: Edit a closed month
- **WHEN** a user tries to save labour, indirect costs or parameters for a closed month
- **THEN** the system SHALL reject it with a conflict error and the screen SHALL show the month as closed and read-only

### Requirement: Reabrir un mes
A user SHALL be able to reopen a closed month after confirming. Reopening SHALL discard the month's stored costs, make it open again and record who reopened it and when.

#### Scenario: Reopen
- **WHEN** a user reopens November
- **THEN** November SHALL be open, its costs SHALL be recalculated on every request, and its settings SHALL be editable again

### Requirement: Resumen mensual
The system SHALL show, for a month, each product's factory cost, its variation against the previous month split by component (raw materials, packaging, labour, indirect cost), and its suggested price with IVA compared with the current store price. The previous month SHALL be taken from its stored costs when closed, or calculated when open.

#### Scenario: Variation by component
- **WHEN** a product's factory cost goes from 200 in October to 220 in November because its raw materials rose by 15 and its labour by 5
- **THEN** November's summary SHALL show +20 (+10 %), split as +15 raw materials and +5 labour

### Requirement: Reportes por mes
The Costo Materia Prima detail, the Precios sugeridos report and the Estimaciones report SHALL accept a month, defaulting to the current one, and SHALL mark when the figures come from a closed month.

#### Scenario: Report for a closed month
- **WHEN** a user opens Precios sugeridos for closed November
- **THEN** the report SHALL show November's stored figures and indicate that the month is closed
