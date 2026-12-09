# Spec Delta

## Purpose
Add up each product's full factory cost from its raw materials, packaging, labour and indirect costs, and derive from it a factory price and a suggested store price with configurable markups, so prices can be compared with what the stores actually charge.

## ADDED Requirements

### Requirement: Costo de fábrica del producto
The system SHALL compute each product's factory cost per unit as its raw material cost increased by the general shrinkage percentage, plus its packaging cost, plus its labour cost, plus its indirect cost (CIF and depreciation). All costs SHALL be without IVA.

#### Scenario: Factory cost
- **WHEN** a product has, per unit, raw materials of 112.74, packaging of 10.00, labour of 69.78, indirect cost of 36.72, and the general shrinkage is 0 %
- **THEN** its factory cost SHALL be 229.24

#### Scenario: General shrinkage
- **WHEN** the raw material cost is 100, the packaging cost is 10 and the general shrinkage is 5 %
- **THEN** the cost SHALL include 105 of raw materials and 10 of packaging

### Requirement: Insumos de empaque
Each insumo SHALL have a category, Materia prima or Empaque, defaulting to Materia prima. Packaging insumos SHALL add to the product cost and SHALL be reported on a separate line from raw materials.

#### Scenario: Packaging line
- **WHEN** a product uses a bag that costs 10 per unit and the bag's category is Empaque
- **THEN** the cost detail SHALL show 10 as packaging and not as raw material

### Requirement: Incidencia de cada insumo
With the process engine, a product's cost detail SHALL list every pure insumo it consumes, including those reached through intermediate products, with its amount per unit and its percentage of the raw material cost.

#### Scenario: Insumo inside a dough
- **WHEN** a croissant uses 45 g of a dough whose 9.5 kg of good output consumes 2 kg of butter at 8,000 per kg
- **THEN** the croissant's detail SHALL list butter with 75.79 per unit

### Requirement: Porcentajes de fábrica y de locales
The system SHALL store, per month, a general factory markup, a general store markup, the general shrinkage, the IVA rate (21 % by default) and a rounding step for the price with IVA. A month without stored values SHALL use those of the latest earlier month, flagged as copied. Markups SHALL be overridable per product category and per product; for each product the most specific value SHALL apply.

#### Scenario: Category override
- **WHEN** the general factory markup is 30 % and the PASTELERIA category has 40 %
- **THEN** a PASTELERIA product SHALL use 40 % and a PANADERIA product SHALL use 30 %

#### Scenario: Product override
- **WHEN** a PASTELERIA product has its own factory markup of 25 %
- **THEN** that product SHALL use 25 %

#### Scenario: Markup and margin
- **WHEN** a user enters a 50 % markup
- **THEN** the screen SHALL show that it equals a 33.3 % margin on the price

### Requirement: Precios sugeridos
The system SHALL compute the factory price as the factory cost × (1 + factory markup), the suggested store price without IVA as the factory price × (1 + store markup), and the suggested store price with IVA as that × (1 + IVA rate), rounded up to the rounding step when one is set.

#### Scenario: Suggested prices
- **WHEN** the factory cost is 229.24, the factory markup is 30 %, the store markup is 80 % and IVA is 21 %
- **THEN** the factory price SHALL be 298.01, the suggested store price SHALL be 536.42 without IVA and 649.07 with IVA

#### Scenario: Rounding
- **WHEN** the rounding step is 10 and the suggested price with IVA is 649.07
- **THEN** the suggested price with IVA SHALL be 650

### Requirement: Reporte de precios sugeridos
The system SHALL offer a "Precios sugeridos" report listing, per enabled product, its cost components, factory cost, factory price, suggested store price without and with IVA, and the current VA and CP store prices with their difference from the suggested price. Products priced below the suggestion SHALL be highlighted, and each product's pending cost items SHALL be shown.

#### Scenario: Product sold below the suggestion
- **WHEN** a product's suggested price with IVA is 650 and its VA price is 600
- **THEN** the report SHALL show a difference of −7.69 % for VA and highlight the product

#### Scenario: Estimates use the configured markups
- **WHEN** a user opens "Estimaciones"
- **THEN** its Precio Fabricación and Precio Sugerido Local SHALL be the factory price and the suggested store price with IVA computed with the configured markups
