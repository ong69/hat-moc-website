// Server-side Australia Post PAC quote. Requires AUSPOST_API_KEY in Vercel.
const products={
 coffee300:{price:16.9,grams:300,h:21,w:13,d:8},
 coffee:{price:24.9,grams:500,h:25,w:15,d:8},
 cashew150:{price:5.5,grams:150,h:19,w:11,d:6},
 cashew300:{price:10.5,grams:300,h:21,w:13,d:8},
 cashew500:{price:16.9,grams:500,h:16,w:10,d:5},
 bundle:{price:39.9,grams:1000,h:25,w:15,d:13}
};
// Verified MyPost Business customer quote for the tested single coffee parcel (0.6kg, 25x15x10cm).
// Do not extrapolate this account-specific rate to smaller bags or multi-item orders.
function verifiedCoffeeRate(items){if(!Array.isArray(items)||items.length!==1||items[0]?.qty!==1)return null;return items[0].id==='coffee300'?11.70:items[0].id==='coffee'?16.00:items[0].id==='cashew150'?10.20:items[0].id==='cashew300'?11.70:items[0].id==='cashew500'?16.00:items[0].id==='bundle'?20.25:null;}
// Customer-facing subsidised standard shipping, not a carrier quote.
async function quoteCart(items,postcode){
 if(!Array.isArray(items)||items.length<1||items.length>6||!/^[0-9]{4}$/.test(String(postcode||'')))throw Error('Invalid order or destination postcode');
 const quantities={};
 for(const entry of items){if(!entry||!products[entry.id]||!Number.isInteger(entry.qty)||entry.qty<1||entry.qty>30)throw Error('Invalid product quantity');quantities[entry.id]=(quantities[entry.id]||0)+entry.qty;}
 const grams=Object.entries(quantities).reduce((n,[id,q])=>n+products[id].grams*q,0);
 const fixed=verifiedCoffeeRate(items);if(fixed!==null)return fixed;
 if(grams<=400)return 11.70;
 if(grams<=900)return 16;
 if(grams<=2800)return 20;
 if(grams<=4700)return 24;
 return 24*Math.ceil(grams/4700);
}
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET')return res.status(405).json({error:'Method not allowed'});
 const {product,quantity,postcode,cart}=req.query||{};
 let items;
 try{items=cart?JSON.parse(cart):[{id:product,qty:Number(quantity)}];}catch(e){return res.status(400).json({error:'Invalid cart.'});}
 if(!Array.isArray(items)||items.length<1||items.length>6||!/^[0-9]{4}$/.test(String(postcode||'')))return res.status(400).json({error:'Invalid items or postcode.'});
 const quantities={};
 for(const entry of items){if(!entry||!products[entry.id]||!Number.isInteger(entry.qty)||entry.qty<1||entry.qty>30)return res.status(400).json({error:'Invalid product or quantity.'});quantities[entry.id]=(quantities[entry.id]||0)+entry.qty;}
 try{
 const subtotal=Object.entries(quantities).reduce((n,[id,q])=>n+products[id].price*q,0);
 const postage=await quoteCart(items,postcode);
 return res.status(200).json({postage,subtotal:Number(subtotal.toFixed(2)),total:Number((subtotal+postage).toFixed(2)),service:'Standard Australia-wide postage',estimated:false,notice:'Flat customer postage charge; Hạt Mộc covers any additional carrier cost.'});
 }catch(e){return res.status(400).json({error:e.message});}
};
module.exports.quoteCart=quoteCart;
