# Laravel 12 CRUD With Vue JS 3 Tutorial - Step-by-Step Guide

This comprehensive guide will walk you through creating a complete CRUD (Create, Read, Update, Delete) application using Laravel 12 and Vue.js 3.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
3. [Database Setup](#database-setup)
4. [Creating the Model and Migration](#creating-the-model-and-migration)
5. [Creating the Controller](#creating-the-controller)
6. [Setting Up Routes](#setting-up-routes)
7. [Installing Vue.js 3](#installing-vuejs-3)
8. [Creating Vue Components](#creating-vue-components)
9. [Setting Up API Integration](#setting-up-api-integration)
10. [Testing the Application](#testing-the-application)

---

## Prerequisites

Before starting, ensure you have the following installed:

- **PHP 8.2+** 
- **Composer** (latest version)
- **Node.js 18+** and **npm**
- **MySQL** or **PostgreSQL**
- **Git**

Verify installations:
```bash
php -v
composer -V
node -v
npm -v
```

---

## Installation

### Step 1: Create a New Laravel Project

```bash
composer create-project laravel/laravel:^12.0 laravel-vue-crud
cd laravel-vue-crud
```

### Step 2: Install Laravel Breeze (Optional but Recommended)

Laravel Breeze provides authentication scaffolding:

```bash
composer require laravel/breeze --dev
php artisan breeze:install vue
npm install
```

### Step 3: Install Additional Dependencies

```bash
npm install axios vue-router@4 pinia
```

---

## Database Setup

### Step 1: Configure Your Database

Edit the `.env` file:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=laravel_vue_crud
DB_USERNAME=root
DB_PASSWORD=your_password
```

### Step 2: Create the Database

```bash
mysql -u root -p
CREATE DATABASE laravel_vue_crud;
EXIT;
```

Or using Laravel Artisan:
```bash
php artisan migrate:fresh
```

---

## Creating the Model and Migration

We'll create a simple "Product" CRUD as an example.

### Step 1: Create Model and Migration

```bash
php artisan make:model Product -m
```

The `-m` flag creates a migration file along with the model.

### Step 2: Edit the Migration File

Open `database/migrations/xxxx_xx_xx_create_products_table.php`:

```php
<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description')->nullable();
            $table->decimal('price', 10, 2);
            $table->integer('quantity')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
```

### Step 3: Update the Model

Open `app/Models/Product.php`:

```php
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'description',
        'price',
        'quantity',
        'is_active',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'quantity' => 'integer',
        'is_active' => 'boolean',
    ];
}
```

### Step 4: Run the Migration

```bash
php artisan migrate
```

---

## Creating the Controller

### Step 1: Create API Controller

```bash
php artisan make:controller Api/ProductController --api
```

### Step 2: Implement CRUD Methods

Open `app/Http/Controllers/Api/ProductController.php`:

```php
<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ProductController extends Controller
{
    /**
     * Display a listing of products.
     */
    public function index(): JsonResponse
    {
        $products = Product::latest()->paginate(10);
        return response()->json($products);
    }

    /**
     * Store a newly created product.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'quantity' => 'required|integer|min:0',
            'is_active' => 'boolean',
        ]);

        $product = Product::create($validated);

        return response()->json([
            'message' => 'Product created successfully',
            'data' => $product
        ], 201);
    }

    /**
     * Display the specified product.
     */
    public function show(Product $product): JsonResponse
    {
        return response()->json($product);
    }

    /**
     * Update the specified product.
     */
    public function update(Request $request, Product $product): JsonResponse
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price' => 'required|numeric|min:0',
            'quantity' => 'required|integer|min:0',
            'is_active' => 'boolean',
        ]);

        $product->update($validated);

        return response()->json([
            'message' => 'Product updated successfully',
            'data' => $product
        ]);
    }

    /**
     * Remove the specified product.
     */
    public function destroy(Product $product): JsonResponse
    {
        $product->delete();

        return response()->json([
            'message' => 'Product deleted successfully'
        ]);
    }
}
```

---

## Setting Up Routes

### Step 1: Add API Routes

Open `routes/api.php`:

```php
<?php

use App\Http\Controllers\Api\ProductController;
use Illuminate\Support\Facades\Route;

Route::apiResource('products', ProductController::class);
```

### Step 2: Enable API Routes (if not already enabled)

In Laravel 12, API routes might need to be enabled in `bootstrap/app.php`:

```php
->withRouting(
    web: __DIR__.'/../routes/web.php',
    api: __DIR__.'/../routes/api.php',
    commands: __DIR__.'/../routes/console.php',
    health: '/up',
)
```

### Step 3: Add CORS Configuration

Ensure CORS is properly configured in `config/cors.php`:

```php
return [
    'paths' => ['api/*', 'sanctum/csrf-cookie'],
    'allowed_methods' => ['*'],
    'allowed_origins' => ['http://localhost:5173', 'http://localhost:3000'],
    'allowed_origins_patterns' => [],
    'allowed_headers' => ['*'],
    'exposed_headers' => [],
    'max_age' => 0,
    'supports_credentials' => true,
];
```

---

## Installing Vue.js 3

### Step 1: Set Up Vue with Vite

Laravel 12 comes with Vite pre-configured. Install Vue dependencies:

```bash
npm install vue@3 vue-router@4 pinia axios
```

### Step 2: Configure Vite for Vue

Update `vite.config.js`:

```javascript
import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.js'],
            refresh: true,
        }),
        vue({
            template: {
                transformAssetUrls: {
                    base: null,
                    includeAbsolute: false,
                },
            },
        }),
    ],
    resolve: {
        alias: {
            '@': '/resources/js',
        },
    },
});
```

### Step 3: Update app.js

Open `resources/js/app.js`:

```javascript
import './bootstrap';
import '../css/app.css';

import { createApp } from 'vue';
import { createPinia } from 'pinia';
import router from './router';
import App from './App.vue';

const app = createApp(App);
const pinia = createPinia();

app.use(pinia);
app.use(router);

app.mount('#app');
```

### Step 4: Create Main App Component

Create `resources/js/App.vue`:

```vue
<template>
  <div id="app">
    <nav class="navbar">
      <router-link to="/" class="nav-link">Home</router-link>
      <router-link to="/products" class="nav-link">Products</router-link>
    </nav>
    
    <main class="container">
      <router-view />
    </main>
  </div>
</template>

<script setup>
// App component
</script>

<style scoped>
.navbar {
  background: #333;
  padding: 1rem;
  margin-bottom: 2rem;
}

.nav-link {
  color: white;
  text-decoration: none;
  margin-right: 1rem;
  padding: 0.5rem 1rem;
  border-radius: 4px;
}

.nav-link:hover {
  background: #555;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}
</style>
```

---

## Creating Vue Components

### Step 1: Set Up Vue Router

Create `resources/js/router/index.js`:

```javascript
import { createRouter, createWebHistory } from 'vue-router';
import Home from '../views/Home.vue';
import ProductList from '../views/products/ProductList.vue';
import ProductCreate from '../views/products/ProductCreate.vue';
import ProductEdit from '../views/products/ProductEdit.vue';

const routes = [
  {
    path: '/',
    name: 'home',
    component: Home,
  },
  {
    path: '/products',
    name: 'products.index',
    component: ProductList,
  },
  {
    path: '/products/create',
    name: 'products.create',
    component: ProductCreate,
  },
  {
    path: '/products/:id/edit',
    name: 'products.edit',
    component: ProductEdit,
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
```

### Step 2: Create Pinia Store for Products

Create `resources/js/stores/product.js`:

```javascript
import { defineStore } from 'pinia';
import axios from 'axios';

export const useProductStore = defineStore('product', {
  state: () => ({
    products: [],
    product: null,
    loading: false,
    error: null,
  }),

  actions: {
    async fetchProducts(page = 1) {
      this.loading = true;
      try {
        const response = await axios.get(`/api/products?page=${page}`);
        this.products = response.data;
        this.error = null;
      } catch (error) {
        this.error = 'Failed to fetch products';
        console.error(error);
      } finally {
        this.loading = false;
      }
    },

    async fetchProduct(id) {
      this.loading = true;
      try {
        const response = await axios.get(`/api/products/${id}`);
        this.product = response.data;
        this.error = null;
      } catch (error) {
        this.error = 'Failed to fetch product';
        console.error(error);
      } finally {
        this.loading = false;
      }
    },

    async createProduct(productData) {
      this.loading = true;
      try {
        const response = await axios.post('/api/products', productData);
        this.error = null;
        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || 'Failed to create product';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async updateProduct(id, productData) {
      this.loading = true;
      try {
        const response = await axios.put(`/api/products/${id}`, productData);
        this.error = null;
        return response.data;
      } catch (error) {
        this.error = error.response?.data?.message || 'Failed to update product';
        throw error;
      } finally {
        this.loading = false;
      }
    },

    async deleteProduct(id) {
      this.loading = true;
      try {
        await axios.delete(`/api/products/${id}`);
        this.products.data = this.products.data.filter(p => p.id !== id);
        this.error = null;
      } catch (error) {
        this.error = 'Failed to delete product';
        console.error(error);
      } finally {
        this.loading = false;
      }
    },
  },
});
```

### Step 3: Create Home View

Create `resources/js/views/Home.vue`:

```vue
<template>
  <div class="home">
    <h1>Welcome to Laravel 12 + Vue 3 CRUD</h1>
    <p>This is a demonstration of building a CRUD application with Laravel 12 and Vue.js 3.</p>
    <router-link to="/products" class="btn btn-primary">View Products</router-link>
  </div>
</template>

<script setup>
// Home view
</script>

<style scoped>
.home {
  text-align: center;
  padding: 2rem;
}

.btn {
  display: inline-block;
  padding: 0.75rem 1.5rem;
  background: #4f46e5;
  color: white;
  text-decoration: none;
  border-radius: 6px;
  margin-top: 1rem;
}

.btn:hover {
  background: #4338ca;
}
</style>
```

### Step 4: Create Product List View

Create `resources/js/views/products/ProductList.vue`:

```vue
<template>
  <div class="product-list">
    <div class="header">
      <h1>Products</h1>
      <router-link to="/products/create" class="btn btn-primary">Add New Product</router-link>
    </div>

    <div v-if="store.loading" class="loading">Loading...</div>
    <div v-if="store.error" class="error">{{ store.error }}</div>

    <table v-if="!store.loading && store.products.data" class="table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Name</th>
          <th>Price</th>
          <th>Quantity</th>
          <th>Status</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="product in store.products.data" :key="product.id">
          <td>{{ product.id }}</td>
          <td>{{ product.name }}</td>
          <td>${{ product.price }}</td>
          <td>{{ product.quantity }}</td>
          <td>
            <span :class="['badge', product.is_active ? 'badge-success' : 'badge-danger']">
              {{ product.is_active ? 'Active' : 'Inactive' }}
            </span>
          </td>
          <td>
            <router-link :to="`/products/${product.id}/edit`" class="btn btn-sm btn-secondary">Edit</router-link>
            <button @click="handleDelete(product.id)" class="btn btn-sm btn-danger">Delete</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="store.products.links" class="pagination">
      <button 
        v-for="(link, index) in store.products.links" 
        :key="index"
        @click="changePage(link.url)"
        :disabled="!link.url || link.active"
        :class="['page-btn', { active: link.active }]"
        v-html="link.label"
      >
      </button>
    </div>
  </div>
</template>

<script setup>
import { onMounted } from 'vue';
import { useProductStore } from '../../stores/product';
import { useRouter } from 'vue-router';

const store = useProductStore();
const router = useRouter();

onMounted(() => {
  store.fetchProducts();
});

const handleDelete = async (id) => {
  if (confirm('Are you sure you want to delete this product?')) {
    await store.deleteProduct(id);
  }
};

const changePage = (url) => {
  if (url) {
    const page = new URL(url).searchParams.get('page');
    store.fetchProducts(page);
  }
};
</script>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 2rem;
}

.table th,
.table td {
  padding: 0.75rem;
  text-align: left;
  border-bottom: 1px solid #ddd;
}

.table th {
  background: #f8f9fa;
  font-weight: 600;
}

.btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  text-decoration: none;
  display: inline-block;
}

.btn-primary {
  background: #4f46e5;
  color: white;
}

.btn-secondary {
  background: #6c757d;
  color: white;
}

.btn-danger {
  background: #dc3545;
  color: white;
  margin-left: 0.5rem;
}

.btn-sm {
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
}

.badge {
  padding: 0.25rem 0.5rem;
  border-radius: 4px;
  font-size: 0.75rem;
}

.badge-success {
  background: #d4edda;
  color: #155724;
}

.badge-danger {
  background: #f8d7da;
  color: #721c24;
}

.pagination {
  display: flex;
  gap: 0.5rem;
  justify-content: center;
}

.page-btn {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  background: white;
  cursor: pointer;
  border-radius: 4px;
}

.page-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.page-btn.active {
  background: #4f46e5;
  color: white;
  border-color: #4f46e5;
}

.loading, .error {
  padding: 1rem;
  text-align: center;
}

.error {
  color: #dc3545;
}
</style>
```

### Step 5: Create Product Create View

Create `resources/js/views/products/ProductCreate.vue`:

```vue
<template>
  <div class="product-form">
    <h1>Create New Product</h1>

    <form @submit.prevent="handleSubmit" class="form">
      <div class="form-group">
        <label for="name">Name</label>
        <input 
          type="text" 
          id="name" 
          v-model="form.name" 
          class="form-control"
          required
        />
        <span v-if="errors.name" class="error">{{ errors.name[0] }}</span>
      </div>

      <div class="form-group">
        <label for="description">Description</label>
        <textarea 
          id="description" 
          v-model="form.description" 
          class="form-control"
          rows="4"
        ></textarea>
        <span v-if="errors.description" class="error">{{ errors.description[0] }}</span>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label for="price">Price</label>
          <input 
            type="number" 
            id="price" 
            v-model.number="form.price" 
            class="form-control"
            step="0.01"
            min="0"
            required
          />
          <span v-if="errors.price" class="error">{{ errors.price[0] }}</span>
        </div>

        <div class="form-group">
          <label for="quantity">Quantity</label>
          <input 
            type="number" 
            id="quantity" 
            v-model.number="form.quantity" 
            class="form-control"
            min="0"
            required
          />
          <span v-if="errors.quantity" class="error">{{ errors.quantity[0] }}</span>
        </div>
      </div>

      <div class="form-group">
        <label class="checkbox-label">
          <input 
            type="checkbox" 
            v-model="form.is_active"
          />
          Is Active
        </label>
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary" :disabled="store.loading">
          {{ store.loading ? 'Creating...' : 'Create Product' }}
        </button>
        <router-link to="/products" class="btn btn-secondary">Cancel</router-link>
      </div>
    </form>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue';
import { useProductStore } from '../../stores/product';
import { useRouter } from 'vue-router';

const store = useProductStore();
const router = useRouter();

const form = reactive({
  name: '',
  description: '',
  price: 0,
  quantity: 0,
  is_active: true,
});

const errors = ref({});

const handleSubmit = async () => {
  errors.value = {};
  try {
    await store.createProduct(form);
    router.push('/products');
  } catch (error) {
    if (error.response?.data?.errors) {
      errors.value = error.response.data.errors;
    }
  }
};
</script>

<style scoped>
.form {
  max-width: 600px;
  margin: 0 auto;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.form-control {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.form-control:focus {
  outline: none;
  border-color: #4f46e5;
  box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.1);
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}

.form-actions {
  display: flex;
  gap: 1rem;
  margin-top: 2rem;
}

.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  text-decoration: none;
  display: inline-block;
  font-size: 1rem;
}

.btn-primary {
  background: #4f46e5;
  color: white;
}

.btn-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-secondary {
  background: #6c757d;
  color: white;
}

.error {
  color: #dc3545;
  font-size: 0.875rem;
  margin-top: 0.25rem;
}
</style>
```

### Step 6: Create Product Edit View

Create `resources/js/views/products/ProductEdit.vue`:

```vue
<template>
  <div class="product-form">
    <h1>Edit Product</h1>

    <div v-if="store.loading" class="loading">Loading...</div>

    <form v-else @submit.prevent="handleSubmit" class="form">
      <div class="form-group">
        <label for="name">Name</label>
        <input 
          type="text" 
          id="name" 
          v-model="form.name" 
          class="form-control"
          required
        />
        <span v-if="errors.name" class="error">{{ errors.name[0] }}</span>
      </div>

      <div class="form-group">
        <label for="description">Description</label>
        <textarea 
          id="description" 
          v-model="form.description" 
          class="form-control"
          rows="4"
        ></textarea>
        <span v-if="errors.description" class="error">{{ errors.description[0] }}</span>
      </div>

      <div class="form-row">
        <div class="form-group">
          <label for="price">Price</label>
          <input 
            type="number" 
            id="price" 
            v-model.number="form.price" 
            class="form-control"
            step="0.01"
            min="0"
            required
          />
          <span v-if="errors.price" class="error">{{ errors.price[0] }}</span>
        </div>

        <div class="form-group">
          <label for="quantity">Quantity</label>
          <input 
            type="number" 
            id="quantity" 
            v-model.number="form.quantity" 
            class="form-control"
            min="0"
            required
          />
          <span v-if="errors.quantity" class="error">{{ errors.quantity[0] }}</span>
        </div>
      </div>

      <div class="form-group">
        <label class="checkbox-label">
          <input 
            type="checkbox" 
            v-model="form.is_active"
          />
          Is Active
        </label>
      </div>

      <div class="form-actions">
        <button type="submit" class="btn btn-primary" :disabled="store.loading">
          {{ store.loading ? 'Updating...' : 'Update Product' }}
        </button>
        <router-link to="/products" class="btn btn-secondary">Cancel</router-link>
      </div>
    </form>
  </div>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useProductStore } from '../../stores/product';

const route = useRoute();
const router = useRouter();
const store = useProductStore();

const form = reactive({
  name: '',
  description: '',
  price: 0,
  quantity: 0,
  is_active: true,
});

const errors = ref({});

onMounted(async () => {
  await store.fetchProduct(route.params.id);
  if (store.product) {
    Object.assign(form, store.product);
  }
});

const handleSubmit = async () => {
  errors.value = {};
  try {
    await store.updateProduct(route.params.id, form);
    router.push('/products');
  } catch (error) {
    if (error.response?.data?.errors) {
      errors.value = error.response.data.errors;
    }
  }
};
</script>

<style scoped>
/* Same styles as ProductCreate.vue */
.form {
  max-width: 600px;
  margin: 0 auto;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
}

.form-control {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 1rem;
}

.form-control:focus {
  outline: none;
  border-color: #4f46e5;
  box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.1);
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}

.form-actions {
  display: flex;
  gap: 1rem;
  margin-top: 2rem;
}

.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  text-decoration: none;
  display: inline-block;
  font-size: 1rem;
}

.btn-primary {
  background: #4f46e5;
  color: white;
}

.btn-primary:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.btn-secondary {
  background: #6c757d;
  color: white;
}

.error {
  color: #dc3545;
  font-size: 0.875rem;
  margin-top: 0.25rem;
}

.loading {
  text-align: center;
  padding: 2rem;
}
</style>
```

### Step 7: Update Bootstrap Configuration

Update `resources/js/bootstrap.js`:

```javascript
import axios from 'axios';

window.axios = axios;

window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';
window.axios.defaults.headers.common['Accept'] = 'application/json';
window.axios.defaults.withCredentials = true;
```

### Step 8: Update CSS

Update `resources/css/app.css`:

```css
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  line-height: 1.6;
  color: #333;
  background: #f5f5f5;
}

#app {
  min-height: 100vh;
}
```

### Step 9: Update Blade Layout

Update `resources/views/app.blade.php`:

```blade
<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Laravel Vue CRUD</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body>
    <div id="app"></div>
</body>
</html>
```

### Step 10: Create a Simple Web Route

Update `routes/web.php`:

```php
<?php

use Illuminate\Support\Facades\Route;

Route::get('/{any?}', function () {
    return view('app');
})->where('any', '.*');
```

---

## Testing the Application

### Step 1: Start the Development Servers

Terminal 1 - Laravel:
```bash
php artisan serve
```

Terminal 2 - Vite:
```bash
npm run dev
```

### Step 2: Access the Application

Open your browser and navigate to:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000/api/products

### Step 3: Test CRUD Operations

1. **Create**: Click "Add New Product" and fill out the form
2. **Read**: View all products on the Products page
3. **Update**: Click "Edit" on any product and modify details
4. **Delete**: Click "Delete" to remove a product

---

## Additional Tips

### 1. Form Validation

Laravel automatically validates data on the server-side. The Vue components handle displaying validation errors.

### 2. Loading States

The Pinia store manages loading states to show spinners during API calls.

### 3. Error Handling

Both frontend and backend handle errors gracefully with user-friendly messages.

### 4. Pagination

The product list includes pagination for handling large datasets.

### 5. Responsive Design

The CSS is designed to be responsive and work on various screen sizes.

---

## Next Steps

- Add authentication with Laravel Sanctum
- Implement search and filtering
- Add image upload functionality
- Create additional CRUD modules
- Add unit and feature tests
- Deploy to production

---

## Troubleshooting

### CORS Issues
Ensure your `config/cors.php` allows your frontend URL.

### API Routes Not Working
Check that API routes are enabled in `bootstrap/app.php`.

### Vue Components Not Loading
Verify Vite configuration and that `@vite` directive is in your blade file.

### Database Connection Errors
Double-check your `.env` database configuration.

---

## Conclusion

You've now built a complete CRUD application with Laravel 12 and Vue.js 3! This foundation can be extended with additional features like authentication, authorization, file uploads, and more.

Happy coding! 🚀
