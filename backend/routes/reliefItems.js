/**
 * Relief Items Route
 * Returns standard item catalog for distribution forms
 */

const express = require('express');
const router = express.Router();

const RELIEF_ITEMS = [
  { id: 'food', name: 'Food Packets', icon: '🍱', defaultUnit: 'packets', units: ['packets', 'kg', 'boxes'] },
  { id: 'water', name: 'Drinking Water', icon: '💧', defaultUnit: 'liters', units: ['liters', 'bottles', 'packets'] },
  { id: 'medicine', name: 'Medicine', icon: '💊', defaultUnit: 'tablets', units: ['tablets', 'boxes', 'kits'] },
  { id: 'clothing', name: 'Clothing', icon: '👕', defaultUnit: 'pieces', units: ['pieces', 'kits'] },
  { id: 'shelter_kit', name: 'Shelter Kit', icon: '⛺', defaultUnit: 'kits', units: ['kits', 'pieces'] },
  { id: 'hygiene_kit', name: 'Hygiene Kit', icon: '🧴', defaultUnit: 'kits', units: ['kits', 'pieces'] },
  { id: 'other', name: 'Other Supplies', icon: '📦', defaultUnit: 'pieces', units: ['pieces', 'kg', 'boxes', 'kits'] }
];

router.get('/', (req, res) => {
  res.json({ success: true, data: RELIEF_ITEMS });
});

module.exports = router;
