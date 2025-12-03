async function loadCart() {
    const cartContainer = document.getElementById('cartContainer');
    
    if (!currentUser) {
        cartContainer.innerHTML = `
            <div style="text-align: center; padding: 50px;">
                <i class="fas fa-bookmark" style="font-size: 80px; color: var(--text-light); margin-bottom: 20px;"></i>
                <h2>Please Login to View Saved Offers</h2>
                <p style="color: var(--text-light); margin: 20px 0;">Login to see your saved offers.</p>
                <a href="login.html" class="btn-primary">Login</a>
            </div>
        `;
        return;
    }
    
    try {
        const { data: cartItems, error } = await supabaseClient
            .from('cart')
            .select(`
                *,
                offers (
                    *,
                    vendors (
                        shop_name,
                        shop_address,
                        location_url
                    )
                )
            `)
            .eq('user_id', currentUser.id);
        
        if (error) throw error;
        
        if (cartItems.length === 0) {
            cartContainer.innerHTML = `
                <div style="text-align: center; padding: 50px;">
                    <i class="fas fa-bookmark" style="font-size: 80px; color: var(--text-light); margin-bottom: 20px;"></i>
                    <h2>No Saved Offers</h2>
                    <p style="color: var(--text-light); margin: 20px 0;">Save offers to view them here later!</p>
                    <a href="offers.html" class="btn-primary">Browse Offers</a>
                </div>
            `;
            return;
        }
        
        let totalSavings = 0;
        
        const cartHTML = `
            <h2 style="margin-bottom: 30px;"><i class="fas fa-bookmark"></i> My Saved Offers (${cartItems.length} items)</h2>
            <div style="display: grid; grid-template-columns: 1fr; gap: 20px;">
                ${cartItems.map(item => {
                    const itemSavings = item.offers.original_price - item.offers.discount_price;
                    totalSavings += itemSavings;
                    
                    return `
                        <div style="background: white; padding: 20px; border-radius: 4px; display: flex; gap: 20px; align-items: center;">
                            <img src="${item.offers.image_url || 'https://via.placeholder.com/150'}" 
                                 style="width: 150px; height: 150px; object-fit: cover; border-radius: 4px;">
                            <div style="flex: 1;">
                                <h3 style="margin-bottom: 10px; font-size: 18px;">${item.offers.title}</h3>
                                <p style="color: var(--text-light); margin-bottom: 10px; display: flex; align-items: center; gap: 5px;">
                                    <i class="fas fa-store"></i> ${item.offers.vendors.shop_name}
                                </p>
                                <div style="margin-bottom: 15px;">
                                    <span style="font-size: 24px; font-weight: 600; margin-right: 10px;">₹${item.offers.discount_price}</span>
                                    <span style="color: var(--text-light); text-decoration: line-through;">₹${item.offers.original_price}</span>
                                    <span style="color: var(--success); margin-left: 10px; font-weight: 600;">
                                        Save ₹${itemSavings.toFixed(2)}
                                    </span>
                                </div>
                                <div style="display: flex; align-items: center; gap: 20px;">
                                    ${item.offers.vendors.location_url ? `
                                        <a href="${item.offers.vendors.location_url}" target="_blank" 
                                           style="background: var(--primary-color); color: white; padding: 10px 20px; border-radius: 2px; text-decoration: none; font-weight: 600;">
                                            <i class="fas fa-directions"></i> Get Directions
                                        </a>
                                    ` : ''}
                                    <button onclick="removeFromCart('${item.id}')" 
                                            style="color: var(--danger); background: none; border: none; cursor: pointer; font-weight: 600;">
                                        <i class="fas fa-trash"></i> Remove
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
            
            <div style="background: white; padding: 25px; border-radius: 4px; margin-top: 30px;">
                <h3 style="margin-bottom: 20px; font-size: 20px;">Summary</h3>
                <div style="border-top: 1px solid var(--border-color); padding-top: 15px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 15px;">
                        <span>Total Offers Saved</span>
                        <span>${cartItems.length}</span>
                    </div>
                    <div style="display: flex; justify-content: space-between; margin-bottom: 15px; color: var(--success);">
                        <span>Total Potential Savings</span>
                        <span>₹${totalSavings.toFixed(2)}</span>
                    </div>
                </div>
            </div>
        `;
        
        cartContainer.innerHTML = cartHTML;
        
    } catch (error) {
        console.error('Error loading saved offers:', error);
        cartContainer.innerHTML = '<p>Error loading saved offers. Please try again.</p>';
    }
}


async function removeFromCart(cartItemId) {
    if (!confirm('Remove this item from cart?')) return;
    
    try {
        const { error } = await supabaseClient
            .from('cart')
            .delete()
            .eq('id', cartItemId);
        
        if (error) throw error;
        
        await loadCart();
        await updateCartBadge();
    } catch (error) {
        console.error('Error removing item:', error);
        alert('Error removing item. Please try again.');
    }
}


// Initialize cart on page load
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        loadCart();
    }, 500);
});
