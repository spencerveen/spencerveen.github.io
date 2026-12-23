# EPOCH — Phase 7A.2A: Wilderness Tribal Families

**Implemented:** Deterministic pre-existing families in newly encountered
wilderness tribes, with stable parent IDs, partners and young characters.
This is family *generation*, not a full family-housing or birth simulation.

## Family generation

- The original seeded tribe placement, names, leader identities, member IDs,
  sex, coordinates and population (2–5) are never rerolled or augmented.
- A **separate** seeded random stream decides whether the existing members
  are a family, leaving the original terrain and tribe-generator sequence alone.
- Approximately **65%** of new tribes receive one family unit. Other tribes
  remain unrelated adults; not every camp is a nuclear family.
- Family arrangements include a single adult and child or two adult parents
  and one or two children. The original leader remains an adult and may
  be the head of the seeded family. No family has more than two initial children.
- Children start at ages **2–15**; parents are aged at least **34**, so
  all generated parent-child age gaps are at least 19 years.
- Parent IDs are saved on each child. Both parents reference the same
  seeded household, and adult partners reference each other reciprocally.
  Relatives and parent-child pairs cannot become future romantic partners
  through the normal 7A.1 friendship progression.
- Parents retain their original male or female avatar sex. Female/male
  parents are shown as Mother/Father in the encounter and profile screens.
  A two-parent household is not forced to contain a mother and father.

## Existing save compatibility

The new record property **`familyVersion`** is saved when the tribe is
discovered. Previously discovered tribes without this property normalize to
`familyVersion: 0`. Those tribes retain their *exact original* roster
and ages instead of suddenly changing an established adult into a child.
Undiscovered tribes use version 1, with deterministic new family ties.
The old placementVersion 1/2 distinction is independent of familyVersion.

## Wilderness and recruitment

Wilderness children now use a smaller version of the existing Quaternius
character, while keeping the same click/interact and terrain streaming rules.
The leader and parents remain full-size.

The tribe encounter identifies parents and children by relationship,
displays the number of children and preserves the original trust quests.
Recruitment still invites the *entire tribe* and requires enough existing
settlement capacity for every arrival. Children do **not** add free beds.

Every arriving villager retains stable `parentIds`, `partnerId`,
`householdId`, `familyRole`, and `headOfHousehold` metadata.
Original adult partners are seeded into the reciprocal 7A.1 relationship
system, and parents and children appear in linked resident profiles.
Children display their proper age and a smaller model after recruitment.
They are not allowed to take adult gathering professions until age 18.
Ordinary resident aging already advances recruited children on the active
village clock.

## Household housing

**7A.2B** gives standard Huts four beds and extended Huts six. Each recruited
family gets an empty Hut when possible. The family can stay together in camp
if that is the only arrangement with space for the entire tribe. Spare beds
in a family Hut are reserved. A move from any member’s profile moves everyone.
The Council moves camping families before independent residents.

Existing saves keep valid assignments. To reunite a split household, select
an empty Hut from a member’s profile. If a head leaves, the oldest remaining
member takes over. Run `node tests/check-households.mjs` to check these rules.

## Phase 7A.2C · Childhood and apprenticeships

The first discovery year anchors the ages of members in family-enabled camps.
Opening a profile, reloading, and streaming a camp back into view use the same
seed and year. Earlier camps without family data retain their original roster.
Wilderness ages stop at 99 to keep the camp available for recruitment. Once
recruited, normal village aging and mortality take over.

Children under 13 run and play in the clearing. From 13 to 17, teens seek a
nearby adult with an assigned job during free time. They prefer a parent when
one is available. A mentor must be awake and within three meters for the
lesson to count. Leaving the settlement stops progress. No goods are created
by practice. Meals, exhaustion, and bedtime take priority.

Each trade needs 30 seconds of supervised practice. At 18 a trained resident
takes 15% less time at the matching gathering task. Travel, hauling, and
production amounts are unchanged. Assign adult jobs through the Council or
a profile. The Council roster shows progress, and each profile records
completed lessons and coming of age.

Run `node tests/check-childhood.mjs` to check aging, practice, and saves.

## Births and care

Phase 7A.2D saves pregnancies and newborns with stable family IDs and inherited appearance. Adults can leave for a vacant Hut when they have no partner or dependent children. An eligible mother is 18 to 44. Both parents must be fed and have two years to recover after birth. NPC couples have a seeded 45% annual chance when eligible. The player chooses when to start a family. At most 60 village residents are supported by the current 3D renderer. Run `node tests/check-births.mjs` to exercise the family lifecycle.

## Checks

`tests/check-tribe-families.mjs` exercises deterministic family graphs,
adult/child age validation, stable existing ID/location data, save migrations,
reciprocal partnerships, family profile links and recruitment.

`tests/browser-tribe-families.mjs` checks child character size and visible
family details in an actual 3D wilderness encounter.
