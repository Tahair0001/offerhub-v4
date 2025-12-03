let vendorData = null;
let vendorId = null;

// Check if user is vendor - IMPROVED VERSION
async function checkVendorAccess() {
    // First check if supabase is available
    if (!window.supabaseClient) {
        console.error('Supabase client not loaded');
        window.location.href = 'login.html';
        return false;
    }
    
    // Get current session
    try {
        const { data: { session }, error } = await window.supabaseClient.auth.getSession();
        
        if (error) throw error;
        
        if (!session || !session.user) {
            alert('Please login first');
            window.location.href = 'login.html';
            return false;
        }
        
        // Set current user
        window.currentUser = session.user;
        
        // Get user profile
        const { data: profile, error: profileError } = await window.supabaseClient
            .from('profiles')
            .select('role, full_name')
            .eq('id', session.user.id)
            .single();
        
        if (profileError) throw profileError;
        
        if (profile && (profile.role === 'vendor' || profile.role === 'admin')) {
            const userNameEl = document.getElementById('userName');
            if (userNameEl) {
                userNameEl.textContent = profile.full_name || 'Vendor';
            }
            return true;
        } else {
            alert('Access denied. This page is for vendors only. Please register as a vendor.');
            window.location.href = 'signup.html';
            return false;
        }
    } catch (error) {
        console.error('Error checking vendor access:', error);
        alert('Error checking access. Please try logging in again.');
        window.location.href = 'login.html';
        return false;
    }
}

// Load vendor data
async function loadVendorData() {
    if (!window.currentUser) return null;
    
    try {
        const { data, error } = await window.supabaseClient
            .from('vendors')
            .select('*')
            .eq('user_id', window.currentUser.id)
            .single();
        
        if (error && error.code !== 'PGRST116') throw error;
        
        vendorData = data;
        vendorId = data?.id;
        
        return data;
    } catch (error) {
        console.error('Error loading vendor data:', error);
        return null;
    }
}

// Show section
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.dashboard-section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Remove active class from all nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Show selected section
    const selectedSection = document.getElementById(sectionName);
    if (selectedSection) {
        selectedSection.style.display = 'block';
    }
    
    // Add active class to clicked nav item
    if (event && event.target) {
        const navItem = event.target.closest('.nav-item');
        if (navItem) {
            navItem.classList.add('active');
        }
    }
    
    // Load section content
    switch(sectionName) {
        case 'overview':
            loadOverview();
            break;
        case 'shop-profile':
            loadShopProfile();
            break;
        case 'offers':
            loadOffers();
            break;
        case 'add-offer':
            loadAddOfferForm();
            break;
       // case 'orders':
       //     loadOrders();
          //  break;
    }
}

// Load Overview - FIXED VERSION
async function loadOverview() {
    const statsCards = document.getElementById('statsCards');
    const recentActivity = document.getElementById('recentActivity');
    
    if (!vendorId) {
        statsCards.innerHTML = `
            <div class="alert alert-info">
                <i class="fas fa-info-circle"></i>
                Please complete your shop profile first to start listing offers.
            </div>
        `;
        return;
    }
    
    try {
        // Get offers
        const { data: offers } = await window.supabaseClient
            .from('offers')
            .select('*')
            .eq('vendor_id', vendorId);
        
        // Calculate offer stats
        const totalOffers = offers?.length || 0;
        const activeOffers = offers?.filter(o => o.is_active).length || 0;
        
        // Get save stats (how many times users saved offers)
        let totalSaves = 0;
        if (offers && offers.length > 0) {
            // Get save counts for each offer
            for (let offer of offers) {
                const { count, error } = await window.supabaseClient
                    .from('cart')
                    .select('*', { count: 'exact', head: true })
                    .eq('offer_id', offer.id);
                
                if (!error) {
                    totalSaves += count || 0;
                }
            }
        }
        
        const avgSaves = totalOffers > 0 ? Math.round(totalSaves / totalOffers) : 0;
        
        // Update stats cards
        statsCards.innerHTML = `
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-tags"></i></div>
                    <div class="stat-value">${totalOffers}</div>
                    <div class="stat-label">Total Offers</div>
                </div>
                <div class="stat-card success">
                    <div class="stat-icon"><i class="fas fa-check-circle"></i></div>
                    <div class="stat-value">${activeOffers}</div>
                    <div class="stat-label">Active Offers</div>
                </div>
                <div class="stat-card secondary">
                    <div class="stat-icon"><i class="fas fa-bookmark"></i></div>
                    <div class="stat-value">${totalSaves}</div>
                    <div class="stat-label">Total Saves</div>
                </div>
                <div class="stat-card info">
                    <div class="stat-icon"><i class="fas fa-chart-line"></i></div>
                    <div class="stat-value">${avgSaves}</div>
                    <div class="stat-label">Avg. Saves/Offer</div>
                </div>
            </div>
        `;
        
        // Recent offers
        recentActivity.innerHTML = `
            <h3 style="margin-bottom: 20px;">Recent Offers</h3>
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Offer Title</th>
                        <th>Price</th>
                        <th>Discount</th>
                        <th>Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${offers && offers.length > 0 ? offers.slice(0, 5).map(offer => `
                        <tr>
                            <td>${offer.title}</td>
                            <td>₹${offer.discount_price}</td>
                            <td>${offer.discount_percentage}% off</td>
                            <td><span class="status-badge ${offer.is_active ? 'active' : 'inactive'}">${offer.is_active ? 'Active' : 'Inactive'}</span></td>
                        </tr>
                    `).join('') : '<tr><td colspan="4" style="text-align: center;">No offers yet</td></tr>'}
                </tbody>
            </table>
        `;
        
    } catch (error) {
        console.error('Error loading overview:', error);
        statsCards.innerHTML = '<div class="alert alert-error">Error loading overview data</div>';
    }
}

// Load Shop Profile
async function loadShopProfile() {
    const content = document.getElementById('shopProfileContent');
    
    const vendor = await loadVendorData();
    
    if (vendor) {
        content.innerHTML = `
            <form id="shopProfileForm" class="form-container">
                <div class="form-row">
                    <div class="form-group">
                        <label>Shop Name *</label>
                        <input type="text" id="shopName" value="${vendor.shop_name || ''}" required>
                    </div>
                    <div class="form-group">
                        <label>Phone Number</label>
                        <input type="tel" id="shopPhone" value="${vendor.shop_phone || ''}">
                    </div>
                </div>
                
                <div class="form-group">
                    <label>Shop Description</label>
                    <textarea id="shopDescription">${vendor.shop_description || ''}</textarea>
                </div>
                
                <div class="form-group">
                    <label>Shop Address *</label>
                    <input type="text" id="shopAddress" value="${vendor.shop_address || ''}" required>
                </div>
                
                <div class="form-group">
                    <label>Store Location (Google Maps URL)</label>
                    <input type="url" id="locationUrl" value="${vendor.location_url || ''}" 
                           placeholder="https://maps.app.goo.gl/xxxxx or https://goo.gl/maps/xxxxx">
                    <small style="color: var(--text-light); display: block; margin-top: 5px;">
                        <i class="fas fa-info-circle"></i> 
                        Open Google Maps → Find your shop → Click Share → Copy link
                    </small>
                </div>
                
                <div class="form-group">
                    <label>GSTIN (Optional)</label>
                    <input type="text" id="gstin" value="${vendor.gstin || ''}">
                </div>
                
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Update Profile
                    </button>
                </div>
            </form>
        `;
    } else {
        content.innerHTML = `
            <form id="shopProfileForm" class="form-container">
                <div class="alert alert-info">
                    <i class="fas fa-info-circle"></i>
                    Create your shop profile to start listing offers on OfferHub
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Shop Name *</label>
                        <input type="text" id="shopName" required placeholder="e.g., Ram Electronics">
                    </div>
                    <div class="form-group">
                        <label>Phone Number</label>
                        <input type="tel" id="shopPhone" placeholder="e.g., +91 98765 43210">
                    </div>
                </div>
                
                <div class="form-group">
                    <label>Shop Description</label>
                    <textarea id="shopDescription" placeholder="Tell customers about your shop"></textarea>
                </div>
                
                <div class="form-group">
                    <label>Shop Address *</label>
                    <input type="text" id="shopAddress" required placeholder="Full address of your shop">
                </div>
                
                <div class="form-group">
                    <label>Store Location (Google Maps URL)</label>
                    <input type="url" id="locationUrl" placeholder="https://maps.app.goo.gl/xxxxx">
                    <small style="color: var(--text-light); display: block; margin-top: 5px;">
                        <i class="fas fa-info-circle"></i> 
                        <strong>How to get your location URL:</strong><br>
                        1. Open Google Maps on your phone or computer<br>
                        2. Search for your shop or drop a pin at your location<br>
                        3. Click "Share" button<br>
                        4. Copy the link and paste it here
                    </small>
                </div>
                
                <div class="form-group">
                    <label>GSTIN (Optional)</label>
                    <input type="text" id="gstin" placeholder="GST Identification Number">
                </div>
                
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-plus-circle"></i> Create Shop Profile
                    </button>
                </div>
            </form>
        `;
    }
    
    document.getElementById('shopProfileForm').addEventListener('submit', saveShopProfile);
}

// Save Shop Profile
async function saveShopProfile(e) {
    e.preventDefault();
    
    const shopData = {
        user_id: window.currentUser.id,
        shop_name: document.getElementById('shopName').value.trim(),
        shop_phone: document.getElementById('shopPhone').value.trim(),
        shop_description: document.getElementById('shopDescription').value.trim(),
        shop_address: document.getElementById('shopAddress').value.trim(),
        location_url: document.getElementById('locationUrl').value.trim() || null,
        gstin: document.getElementById('gstin').value.trim()
    };
    
    try {
        if (vendorId) {
            // Update existing
            const { error } = await window.supabaseClient
                .from('vendors')
                .update(shopData)
                .eq('id', vendorId);
            
            if (error) throw error;
            alert('Shop profile updated successfully!');
        } else {
            // Create new
            const { data, error } = await window.supabaseClient
                .from('vendors')
                .insert(shopData)
                .select()
                .single();
            
            if (error) throw error;
            
            vendorId = data.id;
            vendorData = data;
            alert('Shop profile created successfully!');
        }
        
        await loadVendorData();
        showSection('overview');
        
    } catch (error) {
        console.error('Error saving shop profile:', error);
        alert('Error saving shop profile: ' + error.message);
    }
}

// Load Offers
async function loadOffers() {
    const content = document.getElementById('offersContent');
    
    if (!vendorId) {
        content.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-store"></i>
                <h3>Create Your Shop Profile First</h3>
                <p>You need to set up your shop profile before you can add offers.</p>
            </div>
        `;
        return;
    }
    
    try {
        const { data: offers, error } = await window.supabaseClient
            .from('offers')
            .select('*')
            .eq('vendor_id', vendorId)
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        if (!offers || offers.length === 0) {
            content.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-tags"></i>
                    <h3>No Offers Yet</h3>
                    <p>Start adding offers to attract customers!</p>
                    <button class="btn btn-primary" onclick="showSection('add-offer')" style="margin-top: 20px;">
                        <i class="fas fa-plus"></i> Add Your First Offer
                    </button>
                </div>
            `;
            return;
        }
        
        content.innerHTML = `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Image</th>
                        <th>Title</th>
                        <th>Original Price</th>
                        <th>Discount Price</th>
                        <th>Discount %</th>
                        <th>Status</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${offers.map(offer => `
                        <tr>
                            <td>
                                <img src="${offer.image_url || 'https://via.placeholder.com/60'}" 
                                     style="width: 60px; height: 60px; object-fit: cover; border-radius: 4px;">
                            </td>
                            <td>${offer.title}</td>
                            <td>₹${offer.original_price}</td>
                            <td>₹${offer.discount_price}</td>
                            <td>${offer.discount_percentage}%</td>
                            <td>
                                <span class="status-badge ${offer.is_active ? 'active' : 'inactive'}">
                                    ${offer.is_active ? 'Active' : 'Inactive'}
                                </span>
                            </td>
                            <td>
                                <div class="table-actions">
                                    <button class="btn-icon" onclick="loadEditOfferForm('${offer.id}'); showSection('add-offer')" 
                                            title="Edit">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn-icon" onclick="toggleOfferStatus('${offer.id}', ${!offer.is_active})" 
                                            title="${offer.is_active ? 'Deactivate' : 'Activate'}">
                                        <i class="fas fa-${offer.is_active ? 'eye-slash' : 'eye'}"></i>
                                    </button>
                                    <button class="btn-icon danger" onclick="deleteOffer('${offer.id}')" title="Delete">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        
    } catch (error) {
        console.error('Error loading offers:', error);
        content.innerHTML = '<p>Error loading offers</p>';
    }
}

// Load Add Offer Form
async function loadAddOfferForm() {
    const content = document.getElementById('addOfferContent');
    
    if (!vendorId) {
        content.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-store"></i>
                <h3>Create Your Shop Profile First</h3>
                <p>You need to set up your shop profile before you can add offers.</p>
            </div>
        `;
        return;
    }
    
    try {
        const { data: categories } = await window.supabaseClient
            .from('categories')
            .select('*')
            .order('name');
        
        content.innerHTML = `
            <form id="addOfferForm" class="form-container">
                <div class="form-group">
                    <label>Offer Title *</label>
                    <input type="text" id="offerTitle" required placeholder="e.g., iPhone 15 Pro Max">
                </div>
                
                <div class="form-group">
                    <label>Description</label>
                    <textarea id="offerDescription" placeholder="Describe the offer details"></textarea>
                </div>
                
                <div class="form-group">
                    <label>Category *</label>
                    <select id="offerCategory" required>
                        <option value="">Select Category</option>
                        ${categories.map(cat => `<option value="${cat.id}">${cat.name}</option>`).join('')}
                    </select>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Original Price (₹) *</label>
                        <input type="number" id="originalPrice" required min="0" step="0.01">
                    </div>
                    <div class="form-group">
                        <label>Discount Price (₹) *</label>
                        <input type="number" id="discountPrice" required min="0" step="0.01">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Valid Until</label>
                        <input type="date" id="validUntil">
                    </div>
                    <div class="form-group">
                        <label>Image URL</label>
                        <input type="url" id="imageUrl" placeholder="https://example.com/image.jpg">
                    </div>
                </div>
                
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-plus-circle"></i> Add Offer
                    </button>
                    <button type="reset" class="btn btn-secondary">
                        <i class="fas fa-redo"></i> Reset
                    </button>
                </div>
            </form>
        `;
        
        document.getElementById('addOfferForm').addEventListener('submit', saveOffer);
        
    } catch (error) {
        console.error('Error loading form:', error);
    }
}

// Save Offer
async function saveOffer(e) {
    e.preventDefault();
    
    const originalPrice = parseFloat(document.getElementById('originalPrice').value);
    const discountPrice = parseFloat(document.getElementById('discountPrice').value);
    
    if (discountPrice >= originalPrice) {
        alert('Discount price must be less than original price!');
        return;
    }
    
    const discountPercent = Math.round(((originalPrice - discountPrice) / originalPrice) * 100);
    
    const offerData = {
        vendor_id: vendorId,
        category_id: document.getElementById('offerCategory').value,
        title: document.getElementById('offerTitle').value.trim(),
        description: document.getElementById('offerDescription').value.trim(),
        original_price: originalPrice,
        discount_price: discountPrice,
        discount_percentage: discountPercent,
        valid_until: document.getElementById('validUntil').value || null,
        image_url: document.getElementById('imageUrl').value.trim() || null,
        is_active: true
    };
    
    try {
        const { error } = await window.supabaseClient
            .from('offers')
            .insert(offerData);
        
        if (error) throw error;
        
        alert('Offer added successfully!');
        document.getElementById('addOfferForm').reset();
        showSection('offers');
        
    } catch (error) {
        console.error('Error saving offer:', error);
        alert('Error saving offer: ' + error.message);
    }
}

// Toggle Offer Status
async function toggleOfferStatus(offerId, newStatus) {
    try {
        const { error } = await window.supabaseClient
            .from('offers')
            .update({ is_active: newStatus })
            .eq('id', offerId);
        
        if (error) throw error;
        
        loadOffers();
    } catch (error) {
        console.error('Error toggling status:', error);
        alert('Error updating offer status');
    }
}

// Delete Offer
async function deleteOffer(offerId) {
    if (!confirm('Are you sure you want to delete this offer?')) return;
    
    try {
        const { error } = await window.supabaseClient
            .from('offers')
            .delete()
            .eq('id', offerId);
        
        if (error) throw error;
        
        alert('Offer deleted successfully!');
        loadOffers();
    } catch (error) {
        console.error('Error deleting offer:', error);
        alert('Error deleting offer');
    }
}

// Load Orders - Now Performance Analytics
async function loadOrders() {
    const content = document.getElementById('ordersContent');
    
    if (!vendorId) {
        content.innerHTML = `
            <div class="empty-state">
                <p>Complete your shop profile to see analytics</p>
            </div>
        `;
        return;
    }
    
    try {
        // Get offers with stats (how many times saved)
        const { data: offers, error } = await window.supabaseClient
            .from('offers')
            .select(`
                *,
                cart(count)
            `)
            .eq('vendor_id', vendorId);
        
        if (error) throw error;
        
        // Calculate totals
        let totalOffers = offers?.length || 0;
        let activeOffers = offers?.filter(o => o.is_active).length || 0;
        let totalSaves = 0;
        let avgSavesPerOffer = 0;
        
        if (offers && offers.length > 0) {
            offers.forEach(offer => {
                totalSaves += offer.cart?.[0]?.count || 0;
            });
            avgSavesPerOffer = Math.round(totalSaves / totalOffers);
        }
        
        content.innerHTML = `
            <div class="stats-grid" style="margin-bottom: 30px;">
                <div class="stat-card">
                    <div class="stat-icon"><i class="fas fa-tags"></i></div>
                    <div class="stat-value">${totalOffers}</div>
                    <div class="stat-label">Total Offers</div>
                </div>
                <div class="stat-card success">
                    <div class="stat-icon"><i class="fas fa-check-circle"></i></div>
                    <div class="stat-value">${activeOffers}</div>
                    <div class="stat-label">Active Offers</div>
                </div>
                <div class="stat-card secondary">
                    <div class="stat-icon"><i class="fas fa-bookmark"></i></div>
                    <div class="stat-value">${totalSaves}</div>
                    <div class="stat-label">Total Saves</div>
                </div>
                <div class="stat-card info">
                    <div class="stat-icon"><i class="fas fa-chart-line"></i></div>
                    <div class="stat-value">${avgSavesPerOffer}</div>
                    <div class="stat-label">Avg. Saves per Offer</div>
                </div>
            </div>
            
            <h3 style="margin-bottom: 20px;">Offer Performance Details</h3>
            
            ${offers && offers.length > 0 ? `
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Offer</th>
                            <th>Price</th>
                            <th>Saves</th>
                            <th>Discount</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${offers.map(offer => {
                            const saves = offer.cart?.[0]?.count || 0;
                            return `
                                <tr>
                                    <td>
                                        <div style="display: flex; align-items: center; gap: 10px;">
                                            <img src="${offer.image_url || 'https://via.placeholder.com/40'}" 
                                                 style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;">
                                            <span>${offer.title}</span>
                                        </div>
                                    </td>
                                    <td>₹${offer.discount_price}</td>
                                    <td>
                                        <span style="font-weight: 600; color: ${saves > 0 ? 'var(--success)' : 'var(--text-light)'}">
                                            ${saves} save${saves !== 1 ? 's' : ''}
                                        </span>
                                    </td>
                                    <td>${offer.discount_percentage}%</td>
                                    <td>
                                        <span class="status-badge ${offer.is_active ? 'active' : 'inactive'}">
                                            ${offer.is_active ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
                
                <div style="background: var(--bg-light); padding: 20px; border-radius: 4px; margin-top: 30px;">
                    <h4><i class="fas fa-lightbulb"></i> Insights & Tips</h4>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 15px;">
                        <div>
                            <strong>Most Saved Offer:</strong><br>
                            <span style="color: var(--text-light);">
                                ${offers.reduce((a, b) => (a.cart?.[0]?.count || 0) > (b.cart?.[0]?.count || 0) ? a : b).title}
                            </span>
                        </div>
                        <div>
                            <strong>Average Discount:</strong><br>
                            <span style="color: var(--text-light);">
                                ${Math.round(offers.reduce((sum, o) => sum + o.discount_percentage, 0) / offers.length)}%
                            </span>
                        </div>
                    </div>
                    <ul style="margin-top: 15px; color: var(--text-light); padding-left: 20px;">
                        <li>Offers with images get 3x more saves</li>
                        <li>Higher discounts attract more attention</li>
                        <li>Keep offers active to maintain visibility</li>
                        <li>Update offers regularly to stay fresh</li>
                    </ul>
                </div>
            ` : `
                <div class="empty-state">
                    <i class="fas fa-chart-line"></i>
                    <h3>No Offers Yet</h3>
                    <p>Add your first offer to see performance analytics!</p>
                    <button class="btn btn-primary" onclick="showSection('add-offer')" style="margin-top: 20px;">
                        <i class="fas fa-plus"></i> Add Your First Offer
                    </button>
                </div>
            `}
        `;
        
    } catch (error) {
        console.error('Error loading performance data:', error);
        content.innerHTML = '<div class="alert alert-error">Error loading analytics data</div>';
    }
}

// Load Edit Offer Form
async function loadEditOfferForm(offerId) {
    try {
        const { data: offer, error } = await window.supabaseClient
            .from('offers')
            .select('*')
            .eq('id', offerId)
            .single();
        
        if (error) throw error;
        
        const { data: categories } = await window.supabaseClient
            .from('categories')
            .select('*')
            .order('name');
        
        const content = document.getElementById('addOfferContent');
        const sectionTitle = document.querySelector('#add-offer .section-title');
        sectionTitle.textContent = 'Edit Offer';
        
        content.innerHTML = `
            <form id="editOfferForm" class="form-container">
                <input type="hidden" id="editOfferId" value="${offerId}">
                
                <div class="form-group">
                    <label>Offer Title *</label>
                    <input type="text" id="editOfferTitle" value="${offer.title}" required>
                </div>
                
                <div class="form-group">
                    <label>Description</label>
                    <textarea id="editOfferDescription">${offer.description || ''}</textarea>
                </div>
                
                <div class="form-group">
                    <label>Category *</label>
                    <select id="editOfferCategory" required>
                        <option value="">Select Category</option>
                        ${categories.map(cat => `
                            <option value="${cat.id}" ${cat.id === offer.category_id ? 'selected' : ''}>
                                ${cat.name}
                            </option>
                        `).join('')}
                    </select>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Original Price (₹) *</label>
                        <input type="number" id="editOriginalPrice" value="${offer.original_price}" required min="0" step="0.01">
                    </div>
                    <div class="form-group">
                        <label>Discount Price (₹) *</label>
                        <input type="number" id="editDiscountPrice" value="${offer.discount_price}" required min="0" step="0.01">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Valid Until</label>
                        <input type="date" id="editValidUntil" value="${offer.valid_until ? offer.valid_until.split('T')[0] : ''}">
                    </div>
                    <div class="form-group">
                        <label>Image URL</label>
                        <input type="url" id="editImageUrl" value="${offer.image_url || ''}" placeholder="https://example.com/image.jpg">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label>Status</label>
                        <select id="editOfferStatus">
                            <option value="true" ${offer.is_active ? 'selected' : ''}>Active</option>
                            <option value="false" ${!offer.is_active ? 'selected' : ''}>Inactive</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save"></i> Update Offer
                    </button>
                    <button type="button" class="btn btn-secondary" onclick="showSection('offers')">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                </div>
            </form>
            
            <div class="image-preview" id="imagePreview" style="${offer.image_url ? '' : 'display:none;'}">
                <p><strong>Current Image:</strong></p>
                <img src="${offer.image_url || ''}" alt="Offer Image">
            </div>
        `;
        
        document.getElementById('editOfferForm').addEventListener('submit', updateOffer);
        
    } catch (error) {
        console.error('Error loading edit form:', error);
        alert('Error loading offer details');
    }
}

// Update Offer
async function updateOffer(e) {
    e.preventDefault();
    
    const offerId = document.getElementById('editOfferId').value;
    const originalPrice = parseFloat(document.getElementById('editOriginalPrice').value);
    const discountPrice = parseFloat(document.getElementById('editDiscountPrice').value);
    
    if (discountPrice >= originalPrice) {
        alert('Discount price must be less than original price!');
        return;
    }
    
    const discountPercent = Math.round(((originalPrice - discountPrice) / originalPrice) * 100);
    
    const offerData = {
        title: document.getElementById('editOfferTitle').value.trim(),
        description: document.getElementById('editOfferDescription').value.trim(),
        category_id: document.getElementById('editOfferCategory').value,
        original_price: originalPrice,
        discount_price: discountPrice,
        discount_percentage: discountPercent,
        valid_until: document.getElementById('editValidUntil').value || null,
        image_url: document.getElementById('editImageUrl').value.trim() || null,
        is_active: document.getElementById('editOfferStatus').value === 'true'
    };
    
    try {
        const { error } = await window.supabaseClient
            .from('offers')
            .update(offerData)
            .eq('id', offerId);
        
        if (error) throw error;
        
        alert('Offer updated successfully!');
        showSection('offers');
        
    } catch (error) {
        console.error('Error updating offer:', error);
        alert('Error updating offer: ' + error.message);
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    // Small delay to ensure auth is loaded
    setTimeout(async () => {
        const hasAccess = await checkVendorAccess();
        if (hasAccess) {
            await loadVendorData();
            loadOverview();
        }
    }, 500);
});