# Spec Delta

## Purpose
Value direct labour from configurable monthly figures (average salary, employer contributions, SAC and the productive hours of each person) instead of constants in the code, and use that single plant hourly cost in every product cost.

## ADDED Requirements

### Requirement: Parámetros mensuales de mano de obra
The system SHALL store, per month, the average gross salary, the employer contributions percentage, the SAC percentage and the vacations and attendance bonus percentage. A month without stored values SHALL use those of the latest earlier month that has them, flagged as copied. Saving a month SHALL create or update only that month.

#### Scenario: Defaults for a new installation
- **WHEN** no month has labour parameters
- **THEN** the system SHALL report the employer contributions as 28.82 %, SAC as 8.33 %, vacations and attendance as 0 %, the salary as 0, and the parameters as not configured

#### Scenario: Month copied from the previous one
- **WHEN** November has parameters and December has none
- **THEN** December SHALL show November's values flagged as copied, and saving December SHALL not change November

### Requirement: Personal directo y horas productivas
The system SHALL keep a list of direct production staff (name, active) and, per month, the productive hours of each person. For an active person without hours in a month, the system SHALL use their hours of the latest earlier month, flagged as copied. An inactive person SHALL count only in the months where their hours were stored.

#### Scenario: Load hours for a month
- **WHEN** a user sets 160 productive hours for each of 8 active people in December
- **THEN** December's total productive hours SHALL be 1280

#### Scenario: Deactivated person
- **WHEN** a person with hours stored for November is deactivated in December
- **THEN** November SHALL keep counting their hours, and December and later months SHALL not copy them

### Requirement: Costo por hora de la planta
The system SHALL compute, for each month, the monthly employer cost per person as salary × (1 + contributions % + SAC % + vacations %), and the plant hourly cost as the employer cost per person × the number of active people with hours ÷ the total productive hours. It SHALL be one value for the whole plant.

#### Scenario: Hourly cost
- **WHEN** a month has a salary of 1,200,000, contributions of 28.8 %, SAC of 8.33 %, vacations of 0 % and 8 people with 160 hours each
- **THEN** the employer cost per person SHALL be 1,645,560 and the hourly cost SHALL be 10,284.75

#### Scenario: Labour not configured
- **WHEN** the month has no salary or no productive hours
- **THEN** the hourly cost SHALL be 0 and the month SHALL be reported as not configured

### Requirement: Mano de obra en el costo del producto
Every product cost SHALL value labour with the plant hourly cost of the current month: in the classic engine, as the production hours of the batch × the hourly cost; in the process engine, as the operator minutes ÷ 60 × the hourly cost. Work centre hourly rates SHALL NOT take part in any cost.

#### Scenario: Classic engine
- **WHEN** a product takes 3 hours per batch of 100 units and the hourly cost is 10,284.75
- **THEN** its labour cost SHALL be 30,854.25 per batch and 308.54 per unit

#### Scenario: Process engine
- **WHEN** a process has 48 operator minutes for an output of 10 kg and the hourly cost is 10,284.75
- **THEN** its labour cost SHALL be 8,227.80, or 822.78 per kg

#### Scenario: Cost report without labour configuration
- **WHEN** a product cost is requested and the month's labour is not configured
- **THEN** the labour cost SHALL be 0 and the response SHALL list "Mano de obra sin configurar" among the pending items

### Requirement: Pantalla de mano de obra
The system SHALL offer, under a new "Configuración de costos" menu, a "Mano de obra" screen where the user picks a month, edits its parameters and each person's hours, adds or deactivates people, and sees the employer cost per person, total hours and hourly cost update as values change. The work centres screen SHALL show the plant hourly cost as read-only instead of an editable rate.

#### Scenario: Edit and save a month
- **WHEN** a user changes the salary of December and saves
- **THEN** the screen SHALL show the new hourly cost, and the cost reports SHALL use it

#### Scenario: Work centres screen
- **WHEN** a user opens "Centros de Trabajo"
- **THEN** each centre SHALL show the plant hourly cost of the current month and no editable rate
