# Spec Delta

## ADDED Requirements

### Requirement: Costo de insumos por precio unitario
Every cost the system reports for an insumo used in a product SHALL equal the quantity used times the insumo's precio unitario, in every report and costing engine. The insumo's stock (`cantidad`) SHALL NOT take part in any cost.

#### Scenario: Costo Materia Prima detail
- **WHEN** a product uses 6000 GR of an insumo with Precio 45000 and Presentación 25000 GR
- **THEN** the Costo Materia Prima detail SHALL report a cost of 10800 for that insumo

#### Scenario: Same cost in both engines
- **WHEN** the same product is costed with the classic engine and with the process-graph engine, with the same quantities
- **THEN** both SHALL report the same cost for each insumo

#### Scenario: Stock changes leave costs unchanged
- **WHEN** an insumo's stock changes and nothing else does
- **THEN** the cost reported for every product that uses it SHALL stay the same

#### Scenario: Producción report insumo cost
- **WHEN** the Producción report shows the planned and used cost of an insumo
- **THEN** it SHALL compute both with the insumo's precio unitario

### Requirement: Insumos sin presentación en el costeo
When a product uses an insumo without presentación, the system SHALL cost that insumo at zero and list it as pending in the product's cost detail, instead of failing or inventing a value.

#### Scenario: Product with an insumo missing presentación
- **WHEN** a product's cost is requested and one of its insumos has no presentación
- **THEN** the response SHALL succeed, cost that insumo at 0, and name it among the pending items
