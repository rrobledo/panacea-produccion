# Spec Delta

## Purpose
Load the plant's indirect manufacturing costs and the depreciation of its assets per month, and absorb them into each product's cost by its direct labour hours over the plant's normal hours.

## ADDED Requirements

### Requirement: Ítems de costos indirectos
The system SHALL keep an editable list of indirect cost items, each with a name, a category, an optional purchase expense item and an active flag, and SHALL store an amount per item per month. For an active item without an amount in a month, the system SHALL use its latest earlier amount, flagged as estimated. Items SHALL be deactivated, not deleted.

#### Scenario: Month total
- **WHEN** December has rent of 3,000,000, electricity of 1,500,000 and gas of 2,000,000
- **THEN** December's indirect cost total SHALL be 6,500,000

#### Scenario: Estimated amount
- **WHEN** an active item has an amount for November and none for December
- **THEN** December SHALL use November's amount flagged as estimated

#### Scenario: Deactivated item
- **WHEN** an item is deactivated in December
- **THEN** it SHALL not count in December or later months unless an amount is stored for that month

### Requirement: Sugerencia de importes desde compras
For each item linked to a purchase expense item, the system SHALL show as a suggestion the sum of the net amounts, without IVA, of that month's purchase lines assigned to that expense item. A purchase SHALL NOT change any stored amount by itself.

#### Scenario: Suggested amount
- **WHEN** the electricity item is linked to the expense item "Energía" and December has two purchase lines for it of 700,000 and 800,000 net
- **THEN** the system SHALL suggest 1,500,000 for electricity in December, and the stored amount SHALL not change until a user saves it

### Requirement: Bienes y depreciación
The system SHALL keep assets with a purchase value, a residual value, a useful life in months, a start date, an optional retirement date and an optional linked machine. An asset's monthly depreciation SHALL be (purchase value − residual value) ÷ useful life, from the month of its start date, for as many months as its useful life, and not after the month of its retirement date.

#### Scenario: Asset in use
- **WHEN** an oven worth 12,000,000 with residual 0 and a useful life of 120 months started in March 2026
- **THEN** its depreciation SHALL be 100,000 in every month from March 2026 to February 2036

#### Scenario: Retired asset
- **WHEN** that oven is retired in October 2026
- **THEN** its depreciation SHALL be 100,000 in October 2026 and 0 from November 2026

#### Scenario: Invalid asset
- **WHEN** a user saves an asset with a useful life of 0, or a residual value greater than its purchase value
- **THEN** the system SHALL reject it with a validation error

### Requirement: Tasa CIF por hora
The system SHALL compute, for each month, the CIF rate per hour as (indirect cost total + depreciation total) ÷ normal hours. The normal hours SHALL be the month's stored value or, without one, the month's productive labour hours. Without normal hours the rate SHALL be 0 and the month SHALL be reported as not configured.

#### Scenario: Rate
- **WHEN** December has 6,500,000 of indirect costs, 550,000 of depreciation and 1,280 normal hours
- **THEN** the CIF rate SHALL be 5,507.81 per hour

#### Scenario: Default normal hours
- **WHEN** December has no stored normal hours and its labour has 1,280 productive hours
- **THEN** December's normal hours SHALL be 1,280

### Requirement: CIF en el costo del producto
Every product cost SHALL include its indirect cost as its direct labour hours × the CIF rate of the current month: the production hours of the batch in the classic engine, and the operator minutes ÷ 60 in the process engine. Machine hourly rates SHALL NOT take part in any cost. Without indirect costs configured, the cost SHALL list "Costos de fábrica sin configurar" among the pending items.

#### Scenario: Classic engine
- **WHEN** a product takes 3 hours per batch of 100 units and the CIF rate is 5,507.81
- **THEN** its indirect cost SHALL be 16,523.44 per batch and 165.23 per unit

#### Scenario: Machine rate ignored
- **WHEN** a machine used by a process has an hourly rate stored
- **THEN** the product cost SHALL be the same as with a rate of 0

### Requirement: Pantallas de costos de fábrica y bienes
The system SHALL offer, under "Configuración de costos", a "Costos de fábrica" screen to pick a month, edit each item's amount (showing the suggestion from purchases and whether it is estimated), edit the month's normal hours, and see the total, the depreciation and the CIF rate; and a "Bienes y depreciación" screen to add, edit and retire assets, link them to machines, and see each asset's and the month's depreciation.

#### Scenario: Accept a suggestion
- **WHEN** a user clicks the suggestion next to an item's amount and saves the month
- **THEN** the stored amount SHALL be the suggested value

#### Scenario: Cost reports
- **WHEN** a user opens a product's cost detail
- **THEN** it SHALL show "Costo de fábrica (CIF)" instead of "Costo Máquina"
