// Data: cars with genuine Wikipedia Commons images
const cars = [
  { id: 'suv-1', name: 'Toyota Fortuner', category: 'suv', pricePerDay: 5200, seats: 7, transmission: 'Automatic', image: 'https://upload.wikimedia.org/wikipedia/commons/6/66/2015_Toyota_Fortuner_%28New_Zealand%29.jpg' },
  { id: 'suv-2', name: 'Mahindra XUV700', category: 'suv', pricePerDay: 4800, seats: 7, transmission: 'Manual', image: 'https://upload.wikimedia.org/wikipedia/commons/b/ba/2021_Mahindra_XUV700_2.2_AX7_%28India%29_front_view.png' },
  { id: 'suv-3', name: 'Hyundai Tucson', category: 'suv', pricePerDay: 4500, seats: 5, transmission: 'Automatic', image: 'https://upload.wikimedia.org/wikipedia/commons/6/61/Hyundai_Tucson_1.6_T-GDI_PHEV_Prime_%28IV%29_%E2%80%93_f_05072025.jpg' },
  { id: 'csuv-1', name: 'Hyundai Creta', category: 'compact-suv', pricePerDay: 3200, seats: 5, transmission: 'Automatic', image: 'https://upload.wikimedia.org/wikipedia/commons/2/25/2022_Hyundai_Creta_1.6_Plus_%28Chile%29_front_view.jpg' },
  { id: 'csuv-2', name: 'Kia Seltos', category: 'compact-suv', pricePerDay: 3400, seats: 5, transmission: 'Manual', image: 'https://upload.wikimedia.org/wikipedia/commons/5/5c/Kia_Seltos_SP2_PE_Snow_White_Pearl_%286%29_%28cropped%29.jpg' },
  { id: 'csuv-3', name: 'Tata Nexon', category: 'compact-suv', pricePerDay: 3000, seats: 5, transmission: 'Automatic', image: 'https://upload.wikimedia.org/wikipedia/commons/2/25/Tata_Nexon_Blue_Dual_Tone.jpg' },
  { id: 'hb-1', name: 'Maruti Swift', category: 'hatchback', pricePerDay: 1800, seats: 5, transmission: 'Manual', image: 'https://upload.wikimedia.org/wikipedia/commons/e/ea/Suzuki_Swift_%282024%29_hybrid_IMG_2582.jpg' },
  { id: 'hb-2', name: 'Hyundai i20', category: 'hatchback', pricePerDay: 2000, seats: 5, transmission: 'Automatic', image: 'https://upload.wikimedia.org/wikipedia/commons/e/ea/Hyundai_i20_%28III%2C_Facelift%29_%E2%80%93_f_11102025.jpg' },
  { id: 'hb-3', name: 'Tata Tiago', category: 'hatchback', pricePerDay: 1700, seats: 5, transmission: 'Manual', image: 'https://upload.wikimedia.org/wikipedia/commons/c/ca/2022_Tata_Tiago_XZA%2B_front_20230512.jpg' }
];

const formatINR = (n) => `₹${n.toLocaleString('en-IN')}`;
const byId = (id) => document.getElementById(id);

const carGrid = byId('carGrid');
const filterBtns = document.querySelectorAll('.filter-btn');
const selectedCarTitle = byId('selectedCarTitle');
const selectedCarPrice = byId('selectedCarPrice');
const selectedCarId = byId('selectedCarId');
const pickupDate = byId('pickupDate');
const returnDate = byId('returnDate');
const daysCount = byId('daysCount');
const totalPrice = byId('totalPrice');
const submitBtn = byId('submitBtn');
const toast = byId('toast');

let currentFilter = 'all';
let currentCar = null;

function renderCars(){
  const list = cars.filter(c => currentFilter === 'all' || c.category === currentFilter);
  carGrid.innerHTML = list.map(c => `
    <article class="card" data-id="${c.id}">
      <div class="card-media"><img src="${c.image}" alt="${c.name}"></div>
      <div class="card-body">
        <div class="card-top">
          <span class="badge">${labelFor(c.category)}</span>
          <span class="price">${formatINR(c.pricePerDay)} <small>/ day</small></span>
        </div>
        <h3>${c.name}</h3>
        <div class="meta">
          <span>👥 ${c.seats}</span>
          <span>⚙️ ${c.transmission}</span>
        </div>
      </div>
      <div class="card-footer">
        <button class="select-btn" data-select="${c.id}">Select</button>
      </div>
    </article>
  `).join('');
}
function labelFor(cat){
  if(cat==='suv') return 'SUV';
  if(cat==='compact-suv') return 'Compact SUV';
  if(cat==='hatchback') return 'Hatchback';
  return cat;
}

function attachEvents(){
  filterBtns.forEach(btn => btn.addEventListener('click', () => {
    filterBtns.forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderCars();
  }));

  carGrid.addEventListener('click', (e) => {
    const id = e.target.getAttribute('data-select');
    if(!id) return;
    const car = cars.find(c => c.id === id);
    if(!car) return;
    currentCar = car;
    selectedCarId.value = car.id;
    selectedCarTitle.textContent = car.name;
    selectedCarPrice.innerHTML = `${formatINR(car.pricePerDay)} <small>/ day</small>`;
    updateTotals();
    submitBtn.disabled = false;
    showToast(`${car.name} selected`);
    document.getElementById('booking').scrollIntoView({behavior:'smooth'});
  });

  [pickupDate, returnDate].forEach(inp => inp.addEventListener('change', updateTotals));

  document.getElementById('bookingForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if(!currentCar){ return showToast('Please select a car first'); }

    const {days, total} = computeTotals();
    if(days <= 0){ return showToast('Return must be after pickup'); }

    const payload = {
      carId: selectedCarId.value,
      fullName: byId('fullName').value.trim(),
      phone: byId('phone').value.trim(),
      email: byId('email').value.trim(),
      pickupLocation: byId('pickupLocation').value.trim(),
      pickupDate: pickupDate.value,
      returnDate: returnDate.value,
      days,
      total
    };

    try{
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if(!res.ok){
        const txt = await res.text();
        throw new Error(txt || 'Failed to submit');
      }
      const saved = await res.json();
      showToast(`Booking requested: ${currentCar.name} • ${days} day(s) • ${formatINR(total)}`);
      e.target.reset();
      selectedCarTitle.textContent = 'Select a car to book';
      selectedCarPrice.textContent = '—';
      selectedCarId.value = '';
      currentCar = null;
      daysCount.textContent = '0';
      totalPrice.textContent = '₹0';
      submitBtn.disabled = true;
    }catch(err){
      showToast(String(err.message || err));
    }
  });
}

function computeTotals(){
  const p = new Date(pickupDate.value);
  const r = new Date(returnDate.value);
  if(isNaN(p) || isNaN(r)) return {days:0,total:0};
  const ms = r - p;
  const dayMs = 24*60*60*1000;
  let days = Math.ceil(ms / dayMs);
  if(days < 0) days = 0;
  const price = currentCar ? currentCar.pricePerDay : 0;
  const total = days * price;
  return {days, total};
}

function updateTotals(){
  const {days, total} = computeTotals();
  daysCount.textContent = String(days);
  totalPrice.textContent = formatINR(total);
}

function showToast(msg){
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(()=>toast.classList.remove('show'), 2200);
}

function setDateTimeMins(){
  const now = new Date();
  const pad = n => String(n).padStart(2,'0');
  const local = `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  pickupDate.min = local;
  returnDate.min = local;
}

function init(){
  renderCars();
  attachEvents();
  setDateTimeMins();
  byId('year').textContent = new Date().getFullYear();
}

document.addEventListener('DOMContentLoaded', init);
