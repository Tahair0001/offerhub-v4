// Load categories
async function loadCategories() {
    const categoriesGrid = document.getElementById('categoriesGrid');
    if (!categoriesGrid) return;
    
    try {
        const { data: categories, error } = await supabaseClient
            .from('categories')
            .select('*')
            .order('name');
        
        if (error) throw error;
        
        // Category images mapping
        const categoryImages = {
            'Electronics': 'https://images.unsplash.com/photo-1498049794561-7780e7231661?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
            'Fashion': 'https://images.unsplash.com/photo-1445205170230-053b83016050?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
            'Home & Kitchen': 'https://images.unsplash.com/photo-1556228453-efd6c1ff04f6?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
            'Grocery': 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
            'Beauty': 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
            'Sports': 'https://images.unsplash.com/photo-1536922246289-88c42f957773?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
            'Books': 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
            'Toys': 'https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80'
        };
        
        // Category icons (fallback)
        const categoryIcons = {
            'Electronics': 'fa-laptop',
            'Fashion': 'fa-tshirt',
            'Home & Kitchen': 'fa-home',
            'Grocery': 'fa-shopping-basket',
            'Beauty': 'fa-spa',
            'Sports': 'fa-dumbbell',
            'Books': 'fa-book',
            'Toys': 'fa-gamepad'
        };
        
        categoriesGrid.innerHTML = categories.map(category => {
            const imageUrl = categoryImages[category.name] || null;
            const iconClass = categoryIcons[category.name] || 'fa-tag';
            
            return `
                <div class="category-card" onclick="filterByCategory('${category.id}')">
                    <div class="category-image-container">
                        ${imageUrl 
                            ? `<img src="${imageUrl}" alt="${category.name}" class="category-image" loading="lazy">`
                            : `<div class="category-fallback-icon"><i class="fas ${iconClass}"></i></div>`
                        }
                    </div>
                    <h3>${category.name}</h3>
                </div>
            `;
        }).join('');
        
    } catch (error) {
        console.error('Error loading categories:', error);
        categoriesGrid.innerHTML = '<p>Error loading categories</p>';
    }
}

// Load featured offers
async function loadFeaturedOffers() {
    const featuredOffers = document.getElementById('featuredOffers');
    if (!featuredOffers) return;
    
    featuredOffers.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
    
    try {
        const { data: offers, error } = await supabaseClient
            .from('offers')
            .select(`
                *,
                vendors (
                    shop_name,
                    shop_address,
                    shop_latitude,
                    shop_longitude
                )
            `)
            .eq('is_active', true)
            .gte('valid_until', new Date().toISOString())
            .order('discount_percentage', { ascending: false })
            .limit(8);
        
        if (error) throw error;
        
        if (offers.length === 0) {
            featuredOffers.innerHTML = '<p>No offers available at the moment.</p>';
            return;
        }
        
        featuredOffers.innerHTML = offers.map(offer => createOfferCard(offer)).join('');
    } catch (error) {
        console.error('Error loading offers:', error);
        featuredOffers.innerHTML = '<p>Error loading offers. Please try again later.</p>';
    }
}

// Create offer card HTML
function createOfferCard(offer) {
    const discountPercent = Math.round(
        ((offer.original_price - offer.discount_price) / offer.original_price) * 100
    );
    
    // Truncate long text
    const truncatedTitle = offer.title.length > 50 
        ? offer.title.substring(0, 50) + '...' 
        : offer.title;
    
    const truncatedShopName = offer.vendors.shop_name.length > 25
        ? offer.vendors.shop_name.substring(0, 25) + '...'
        : offer.vendors.shop_name;
    
    const truncatedAddress = offer.vendors.shop_address.length > 40 
        ? offer.vendors.shop_address.substring(0, 40) + '...' 
        : offer.vendors.shop_address;
    
    // Ensure prices are numbers
    const discountPrice = typeof offer.discount_price === 'number' ? offer.discount_price : parseFloat(offer.discount_price);
    const originalPrice = typeof offer.original_price === 'number' ? offer.original_price : parseFloat(offer.original_price);
    
    return `
        <div class="offer-card" onclick="viewOfferDetails('${offer.id}')">
            <div class="offer-image-container">
                <img src="${offer.image_url || 'https://via.placeholder.com/300x200/4A6FA5/FFFFFF?text=Offer+Image'}" 
                     alt="${offer.title}" 
                     class="offer-image"
                     loading="lazy">
                <div class="discount-badge">${discountPercent}% OFF</div>
            </div>
            
            <div class="offer-content">
                <h3 class="offer-title" title="${offer.title}">${truncatedTitle}</h3>
                
                <p class="offer-vendor" title="${offer.vendors.shop_name}">
                    <i class="fas fa-store"></i> ${truncatedShopName}
                </p>
                
                <div class="offer-pricing">
                    <span class="offer-price">₹${discountPrice.toLocaleString()}</span>
                    <div style="margin-top: 5px;">
                        <span class="offer-original-price">₹${originalPrice.toLocaleString()}</span>
                        <span class="offer-discount">Save ₹${(originalPrice - discountPrice).toLocaleString()}</span>
                    </div>
                </div>
                
                <p class="offer-location" title="${offer.vendors.shop_address}">
                    <i class="fas fa-map-marker-alt"></i> ${truncatedAddress}
                </p>
                
                <div class="offer-actions">
                    <button class="btn-offer-action btn-save" onclick="event.stopPropagation(); saveOffer('${offer.id}')">
                        <i class="fas fa-bookmark"></i> Save Offer
                    </button>
                </div>
            </div>
        </div>
    `;
}

// Save offer function
async function saveOffer(offerId) {
    if (!currentUser) {
        showAlert('Please login to save offers', 'error');
        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1500);
        return;
    }
    
    try {
        // Check if offer already saved
        const { data: existing } = await supabaseClient
            .from('cart')
            .select('*')
            .eq('user_id', currentUser.id)
            .eq('offer_id', offerId)
            .single();
        
        if (existing) {
            showAlert('This offer is already saved!', 'info');
        } else {
            const { error } = await supabaseClient
                .from('cart')
                .insert({ 
                    user_id: currentUser.id, 
                    offer_id: offerId,
                    quantity: 1
                });
            
            if (error) throw error;
            
            await updateCartBadge();
            showAlert('Offer saved to your bookmarks!', 'success');
        }
    } catch (error) {
        console.error('Error saving offer:', error);
        showAlert('Error saving offer. Please try again.', 'error');
    }
}

// View offer details
function viewOfferDetails(offerId) {
    window.location.href = `product-details.html?id=${offerId}`;
}

// Filter by category
function filterByCategory(categoryId) {
    window.location.href = `offers.html?category=${categoryId}`;
}

// Show alert message
function showAlert(message, type = 'info') {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    alertDiv.style.position = 'fixed';
    alertDiv.style.top = '80px';
    alertDiv.style.right = '20px';
    alertDiv.style.zIndex = '9999';
    alertDiv.style.minWidth = '250px';
    
    document.body.appendChild(alertDiv);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 3000);
}

// Search functionality
function setupSearch() {
    const searchBtn = document.getElementById('searchBtn');
    const searchInput = document.getElementById('searchInput');
    
    if (searchBtn && searchInput) {
        searchBtn.addEventListener('click', () => {
            const query = searchInput.value.trim();
            if (query) {
                window.location.href = `offers.html?search=${encodeURIComponent(query)}`;
            }
        });
        
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const query = searchInput.value.trim();
                if (query) {
                    window.location.href = `offers.html?search=${encodeURIComponent(query)}`;
                }
            }
        });
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadCategories();
    loadFeaturedOffers();
    setupSearch();
});