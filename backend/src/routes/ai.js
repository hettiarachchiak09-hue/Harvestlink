import { Router } from 'express';
const router = Router();

// MVP estimator: transparent indicative guidance, not a trained ML model.
router.post('/price-suggestion', (req,res) => {
  const { crop, quantity_kg, base_price_lkr } = req.body;
  const quantity = Number(quantity_kg), base = Number(base_price_lkr);
  if (!crop || !(quantity > 0) || !(base > 0))
    return res.status(400).json({message:'Provide crop, quantity and a positive base price.'});
  const volumeFactor = quantity >= 1000 ? 0.96 : quantity >= 250 ? 0.985 : 1;
  const suggested = Math.round(base * volumeFactor);
  res.json({
    crop, currency:'LKR', suggested_price_per_kg:suggested,
    low_estimate:Math.round(suggested*0.9), high_estimate:Math.round(suggested*1.1),
    explanation:'Indicative MVP estimate based on the supplied base price and quantity only. Check current local market prices before selling.',
    model:'rule-based-mvp'
  });
});
export default router;
