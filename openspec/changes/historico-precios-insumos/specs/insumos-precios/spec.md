# Spec Delta

## Purpose
Keep the price history of every insumo with its effective date, so the price in force on any date can be known, and turn the prices on purchase invoices into proposals that a user approves or rejects instead of changing prices automatically.

## ADDED Requirements

### Requirement: Historial de precios del insumo
The system SHALL keep, for every insumo, a history of prices. Each entry SHALL record the price of the presentación, the presentación, the unit price derived from them, the date from which it applies (vigente desde), its origin (manual or compra), its state (propuesto, aprobado or rechazado), the user who created or resolved it when known, and the purchase line it came from when its origin is compra. Entries SHALL never be overwritten by a later price.

#### Scenario: View an insumo's price history
- **WHEN** a user opens the edit page of an insumo
- **THEN** the system SHALL show its price history, newest first, with vigente desde, precio, presentación, precio unitario, origen, estado and usuario

#### Scenario: Existing insumos after the upgrade
- **WHEN** the system is upgraded with an insumo that already has a price
- **THEN** that insumo's history SHALL contain one approved manual entry with its current precio and presentación, vigente desde the first day of the month of the upgrade

### Requirement: Precio vigente en una fecha
The price in force for an insumo on a date SHALL be the approved entry with the latest vigente desde on or before that date; between entries with the same vigente desde, the one recorded last wins. Proposed and rejected entries SHALL never be in force. The insumo's `precio`, `presentacion_cantidad` and `precio_unitario` SHALL always equal the price in force today.

#### Scenario: Price on a past date
- **WHEN** an insumo has approved prices of 40000 vigente desde 2026-10-01 and 45000 vigente desde 2026-11-15
- **THEN** its price in force on 2026-11-10 SHALL be 40000 and on 2026-11-20 SHALL be 45000

#### Scenario: Backdated approval does not override a newer price
- **WHEN** a price vigente desde 2026-11-01 is approved while an approved price vigente desde 2026-11-15 exists
- **THEN** the insumo's current price SHALL stay the one vigente desde 2026-11-15

#### Scenario: Future dates rejected
- **WHEN** a user tries to record or approve a price vigente desde a date after today
- **THEN** the system SHALL reject it with a validation error

### Requirement: Cambio manual de precio
Creating an insumo, or changing its precio or presentación through the insumo form or API, SHALL record an approved manual entry vigente desde today, with the user when the request identifies one. Changing only other fields, such as the stock, SHALL NOT record an entry.

#### Scenario: Manual price change
- **WHEN** a user changes an insumo's precio from 45000 to 48000 and saves
- **THEN** the history SHALL gain an approved manual entry of 48000 vigente desde today with that user, and the previous entry SHALL remain

#### Scenario: Stock-only change
- **WHEN** a user changes only an insumo's stock
- **THEN** the history SHALL not change

### Requirement: Propuesta de precio desde una compra
When a purchase is recorded with a line for an insumo, the system SHALL propose a new price for that insumo if the line's price differs from the price in force on the purchase date. The proposed price of the presentación SHALL be the line's net amount without IVA divided by its quantity, the presentación SHALL be the insumo's current one, and vigente desde SHALL be the purchase date. A purchase SHALL NOT change an insumo's price by itself.

#### Scenario: Purchase with a different price
- **WHEN** a purchase dated 2026-12-01 has a line of 2 units of an insumo at 48000 each with no discount, and the insumo's price in force is 45000
- **THEN** the system SHALL record a proposed entry of 48000 vigente desde 2026-12-01 linked to that line, and the insumo's price SHALL stay 45000

#### Scenario: Purchase at the same price
- **WHEN** a purchase line's net price per unit equals the insumo's price in force on the purchase date
- **THEN** the system SHALL not record a proposal

#### Scenario: Discount on the line
- **WHEN** a line has 2 units at 50000 each and a discount of 4000
- **THEN** the proposed price SHALL be 48000

#### Scenario: Newer proposal for the same insumo
- **WHEN** an insumo already has a pending proposal and another purchase proposes a price for it
- **THEN** only the proposal with the latest purchase date SHALL stay pending, and the other SHALL be rejected

#### Scenario: Purchase deleted
- **WHEN** a purchase whose line produced a pending proposal is deleted
- **THEN** that proposal SHALL be removed, and approved entries that came from it SHALL remain without the purchase link

### Requirement: Listado de precios propuestos
The system SHALL list pending proposals with the insumo, the purchase (proveedor, comprobante number and date), the current and proposed unit price, and the percentage change between them.

#### Scenario: View pending proposals
- **WHEN** a user opens "Precios propuestos"
- **THEN** the system SHALL show every pending proposal with those fields

### Requirement: Aprobar o rechazar precios propuestos
Any user SHALL be able to approve a pending proposal, optionally correcting its precio, presentación or vigente desde, or reject it. Approving SHALL make it an approved entry and update the insumo's current price when it becomes the price in force. Rejecting SHALL leave the insumo's price unchanged.

#### Scenario: Approve a proposal
- **WHEN** a user approves a pending proposal of 48000 vigente desde 2026-12-01 for an insumo whose newest approved price is from 2026-11-15
- **THEN** the entry SHALL become approved with that user, and the insumo's precio SHALL become 48000

#### Scenario: Approve with corrections
- **WHEN** a user approves a proposal changing its presentación from 25000 to 50000
- **THEN** the approved entry and the insumo SHALL use presentación 50000

#### Scenario: Reject a proposal
- **WHEN** a user rejects a pending proposal
- **THEN** the entry SHALL become rejected with that user and the insumo's price SHALL not change

#### Scenario: Already resolved proposal
- **WHEN** a user tries to approve or reject an entry that is not pending
- **THEN** the system SHALL reject the request with a conflict error

#### Scenario: Insumos with pending proposals in the list
- **WHEN** a user opens the insumo list and an insumo has a pending proposal
- **THEN** that insumo SHALL be marked as having a pending price proposal
