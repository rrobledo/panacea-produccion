# Spec Delta

## MODIFIED Requirements

### Requirement: Estimaciones Report
The system SHALL display a read-only list of product cost/price estimates (`GET /costos/precio_productos`) filterable by Año and Mes, with functioning filters. By default the list SHALL show only final products (naturaleza Terminado), with an *Incluir intermedios* option to also show semielaborados, and each product SHALL open its layered cost detail for the selected month.

#### Scenario: View estimates
- **WHEN** a user opens "Estimaciones"
- **THEN** the system SHALL display Producto, Costo MP/MO/Fabricación/Total, Precio Fabricación, Precio Sugerido Local, Precio Local, and Ganancia Fabricación columns

#### Scenario: Apply a filter
- **WHEN** a user changes the Año or Mes filter
- **THEN** the system SHALL refetch and re-render the list scoped to that filter

#### Scenario: Only final products by default
- **WHEN** a user opens "Estimaciones"
- **THEN** products whose naturaleza is Semielaborado SHALL NOT be listed, and the export SHALL contain only the listed products

#### Scenario: Include intermediates
- **WHEN** a user turns on *Incluir intermedios*
- **THEN** the list SHALL also show the semielaborados, marked as intermediates

#### Scenario: Open the cost detail
- **WHEN** a user clicks a product in "Estimaciones" with a month selected
- **THEN** the system SHALL open that product's layered cost detail for the same month
