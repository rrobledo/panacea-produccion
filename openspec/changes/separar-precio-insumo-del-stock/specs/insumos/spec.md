# Spec Delta

## MODIFIED Requirements

### Requirement: List Insumos
The system SHALL display a list of raw materials (`GET /costos/insumos`) with Nombre, Presentación, Unidad de Medida, Precio, Precio Unitario, and Stock columns, in Spanish.

#### Scenario: View insumo list
- **WHEN** an authenticated user opens "Insumos"
- **THEN** the system SHALL display all insumos returned by the backend in a sortable, searchable grid

#### Scenario: Insumo without presentación
- **WHEN** an insumo has no presentación
- **THEN** its Precio Unitario cell SHALL show that it is missing instead of a number

### Requirement: Create Insumo
The system SHALL allow creating a new insumo with Nombre, Presentación, Unidad de Medida (ML/GR/UN/KG/LT), Precio, and Stock.

#### Scenario: Successful creation
- **WHEN** a user submits the "Nuevo Insumo" form with all required fields
- **THEN** the system SHALL POST to `/costos/insumos`, show a success confirmation, and return to the insumo list

#### Scenario: Missing required field
- **WHEN** a user submits the form without Nombre, Presentación, Unidad de Medida, Precio, or Stock
- **THEN** the system SHALL block submission and show a validation error on the missing field

#### Scenario: Non-positive presentación
- **WHEN** a user submits a Presentación of zero or less
- **THEN** the system SHALL reject it with a validation error, both in the form and in the API

#### Scenario: API client that does not send presentación
- **WHEN** a client POSTs an insumo without `presentacion_cantidad`
- **THEN** the system SHALL create it using its `cantidad` as presentación when that is greater than zero, and without presentación otherwise

### Requirement: Edit Insumo
The system SHALL allow editing an existing insumo's fields, with `id` and Precio Unitario shown read-only.

#### Scenario: Successful update
- **WHEN** a user changes a field on an existing insumo and saves
- **THEN** the system SHALL PUT the updated record to `/costos/insumos/{id}` and show a success confirmation

#### Scenario: Update without presentación
- **WHEN** a client PUTs an insumo without `presentacion_cantidad`
- **THEN** the system SHALL keep the insumo's current presentación

## ADDED Requirements

### Requirement: Precio unitario del insumo
The system SHALL expose, for every insumo, a read-only `precio_unitario` equal to `precio / presentacion_cantidad`: the cost of one unit of its unidad de medida. It SHALL be null when the insumo has no presentación.

#### Scenario: Unit price from presentación
- **WHEN** an insumo has Precio 45000 and Presentación 25000 GR
- **THEN** the API SHALL return `precio_unitario` 1.8

#### Scenario: Stock does not affect unit price
- **WHEN** an insumo's stock (`cantidad`) changes
- **THEN** its `precio_unitario` SHALL stay the same

### Requirement: Presentación inicial de insumos existentes
The system SHALL set the presentación of each insumo that existed before this change from its opening stock movement ("Apertura"), which recorded the original cantidad, and fall back to the current cantidad when there is none.

#### Scenario: Insumo with opening movement
- **WHEN** an insumo has an "Apertura" movement of 25000 and a current cantidad of 18000
- **THEN** its presentación SHALL be 25000

#### Scenario: Insumo without a usable value
- **WHEN** neither the opening movement nor the current cantidad is greater than zero
- **THEN** the insumo SHALL be left without presentación
