/**
 * Starter templates for the AI website builder.
 * Each template provides a minimal scaffold that the AI builds upon.
 */

export interface Template {
  id: string
  name: string
  description: string
  icon: string
  category: string
  files: Record<string, string>
}

export const TEMPLATES: Template[] = [
  {
    id: 'landing-page',
    name: 'Landing Page',
    description: 'High-converting landing page with hero, features, testimonials, pricing, and CTA',
    icon: '🚀',
    category: 'Marketing',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Landing Page</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>body { font-family: 'Inter', sans-serif; }</style>
</head>
<body class="bg-gray-950 text-white">
  <header class="fixed inset-x-0 top-0 z-50 backdrop-blur-md bg-gray-950/80 border-b border-white/5">
    <nav class="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
      <a href="#" class="text-xl font-bold">Brand</a>
      <div class="hidden md:flex items-center gap-8">
        <a href="#features" class="text-sm text-gray-400 hover:text-white transition">Features</a>
        <a href="#pricing" class="text-sm text-gray-400 hover:text-white transition">Pricing</a>
        <a href="#" class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-500 transition">Get Started</a>
      </div>
    </nav>
  </header>
  <main>
    <section class="pt-32 pb-20 px-6 text-center">
      <h1 class="text-5xl md:text-7xl font-extrabold leading-tight">
        Build Something<br><span class="bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">Amazing</span>
      </h1>
      <p class="mt-6 text-lg text-gray-400 max-w-2xl mx-auto">Your product description goes here. Make it compelling.</p>
      <div class="mt-10 flex justify-center gap-4">
        <a href="#" class="rounded-lg bg-blue-600 px-6 py-3 font-medium hover:bg-blue-500 transition">Get Started Free</a>
        <a href="#" class="rounded-lg border border-white/10 px-6 py-3 font-medium hover:bg-white/5 transition">Learn More</a>
      </div>
    </section>
    <section id="features" class="py-20 px-6"><div class="max-w-7xl mx-auto"><h2 class="text-3xl font-bold text-center mb-12">Features</h2></div></section>
    <section id="pricing" class="py-20 px-6 bg-gray-900/50"><div class="max-w-7xl mx-auto"><h2 class="text-3xl font-bold text-center mb-12">Pricing</h2></div></section>
  </main>
  <footer class="py-12 px-6 border-t border-white/5 text-center text-sm text-gray-500">&copy; 2026 Brand. All rights reserved.</footer>
</body>
</html>`,
    },
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    description: 'Creative portfolio with project gallery, about, skills, and contact',
    icon: '🎨',
    category: 'Personal',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Portfolio</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>body { font-family: 'Inter', sans-serif; }</style>
</head>
<body class="bg-gray-950 text-white">
  <nav class="fixed inset-x-0 top-0 z-50 backdrop-blur-md bg-gray-950/80 border-b border-white/5 px-6 py-4">
    <div class="max-w-6xl mx-auto flex justify-between items-center">
      <span class="font-bold text-lg">Portfolio</span>
      <div class="flex gap-6 text-sm text-gray-400">
        <a href="#work" class="hover:text-white transition">Work</a>
        <a href="#about" class="hover:text-white transition">About</a>
        <a href="#contact" class="hover:text-white transition">Contact</a>
      </div>
    </div>
  </nav>
  <main class="pt-24">
    <section class="py-20 px-6 text-center">
      <h1 class="text-5xl md:text-6xl font-extrabold">Hi, I'm <span class="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">Your Name</span></h1>
      <p class="mt-4 text-lg text-gray-400">Designer & Developer</p>
    </section>
    <section id="work" class="py-16 px-6"><div class="max-w-6xl mx-auto"><h2 class="text-2xl font-bold mb-8">Selected Work</h2><div class="grid md:grid-cols-2 gap-6"></div></div></section>
    <section id="about" class="py-16 px-6 bg-gray-900/50"><div class="max-w-4xl mx-auto"><h2 class="text-2xl font-bold mb-4">About</h2></div></section>
    <section id="contact" class="py-16 px-6"><div class="max-w-xl mx-auto"><h2 class="text-2xl font-bold mb-8 text-center">Get in Touch</h2></div></section>
  </main>
  <footer class="py-8 text-center text-sm text-gray-500 border-t border-white/5">&copy; 2026 Your Name</footer>
</body>
</html>`,
    },
  },
  {
    id: 'saas',
    name: 'SaaS Product',
    description: 'SaaS product page with features, pricing tiers, FAQ, and signup',
    icon: '💼',
    category: 'Business',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SaaS Product</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>body { font-family: 'Inter', sans-serif; }</style>
</head>
<body class="bg-white text-gray-900">
  <header class="fixed inset-x-0 top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
    <nav class="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
      <span class="text-xl font-bold">ProductName</span>
      <div class="hidden md:flex items-center gap-8">
        <a href="#features" class="text-sm text-gray-600 hover:text-gray-900 transition">Features</a>
        <a href="#pricing" class="text-sm text-gray-600 hover:text-gray-900 transition">Pricing</a>
        <a href="#faq" class="text-sm text-gray-600 hover:text-gray-900 transition">FAQ</a>
        <a href="#" class="rounded-lg bg-gray-900 text-white px-4 py-2 text-sm font-medium hover:bg-gray-800 transition">Start Free Trial</a>
      </div>
    </nav>
  </header>
  <main>
    <section class="pt-32 pb-20 px-6 text-center">
      <div class="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 mb-6">New: AI-Powered Features</div>
      <h1 class="text-5xl md:text-6xl font-extrabold leading-tight">The modern way to<br>manage your business</h1>
      <p class="mt-6 text-lg text-gray-600 max-w-2xl mx-auto">Streamline operations, boost productivity, and scale with confidence.</p>
    </section>
    <section id="features" class="py-20 px-6"><div class="max-w-7xl mx-auto"><h2 class="text-3xl font-bold text-center mb-12">Everything you need</h2></div></section>
    <section id="pricing" class="py-20 px-6 bg-gray-50"><div class="max-w-5xl mx-auto"><h2 class="text-3xl font-bold text-center mb-12">Simple pricing</h2></div></section>
    <section id="faq" class="py-20 px-6"><div class="max-w-3xl mx-auto"><h2 class="text-3xl font-bold text-center mb-12">FAQ</h2></div></section>
  </main>
  <footer class="py-12 px-6 border-t text-center text-sm text-gray-500">&copy; 2026 ProductName. All rights reserved.</footer>
</body>
</html>`,
    },
  },
  {
    id: 'ecommerce',
    name: 'E-Commerce',
    description: 'Online store with product grid, cart, categories, and checkout flow',
    icon: '🛒',
    category: 'Commerce',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Store</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>body { font-family: 'Inter', sans-serif; }</style>
</head>
<body class="bg-white text-gray-900">
  <header class="sticky top-0 z-50 bg-white border-b border-gray-100">
    <nav class="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
      <a href="#" class="text-xl font-bold">Store</a>
      <div class="flex items-center gap-6">
        <a href="#" class="text-sm text-gray-600 hover:text-gray-900">Shop</a>
        <a href="#" class="text-sm text-gray-600 hover:text-gray-900">Categories</a>
        <button class="relative"><svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"/></svg><span class="absolute -top-1 -right-1 w-4 h-4 bg-blue-600 text-white text-xs rounded-full flex items-center justify-center">0</span></button>
      </div>
    </nav>
  </header>
  <main class="max-w-7xl mx-auto px-6 py-12">
    <h1 class="text-3xl font-bold mb-8">All Products</h1>
    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6"></div>
  </main>
  <footer class="py-12 px-6 border-t text-center text-sm text-gray-500">&copy; 2026 Store</footer>
</body>
</html>`,
    },
  },
  {
    id: 'blog',
    name: 'Blog',
    description: 'Clean blog with article list, sidebar, search, and post view',
    icon: '📝',
    category: 'Content',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Blog</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>body { font-family: 'Inter', sans-serif; }</style>
</head>
<body class="bg-gray-50 text-gray-900">
  <header class="bg-white border-b border-gray-100">
    <nav class="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
      <a href="#" class="text-xl font-bold">Blog</a>
      <div class="flex items-center gap-4">
        <input type="search" placeholder="Search..." class="rounded-lg border border-gray-200 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20">
      </div>
    </nav>
  </header>
  <main class="max-w-5xl mx-auto px-6 py-12">
    <div class="grid md:grid-cols-3 gap-8">
      <div class="md:col-span-2 space-y-8"></div>
      <aside class="space-y-6"></aside>
    </div>
  </main>
  <footer class="py-8 text-center text-sm text-gray-500 border-t">&copy; 2026 Blog</footer>
</body>
</html>`,
    },
  },
  {
    id: 'restaurant',
    name: 'Restaurant',
    description: 'Restaurant site with menu, reservations, gallery, hours, and location',
    icon: '🍽️',
    category: 'Local Business',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Restaurant</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <style>.font-display { font-family: 'Playfair Display', serif; } body { font-family: 'Inter', sans-serif; }</style>
</head>
<body class="bg-stone-950 text-white">
  <header class="fixed inset-x-0 top-0 z-50 bg-stone-950/80 backdrop-blur-md">
    <nav class="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
      <span class="font-display text-2xl">Restaurant</span>
      <div class="hidden md:flex items-center gap-8">
        <a href="#menu" class="text-sm text-stone-400 hover:text-white transition">Menu</a>
        <a href="#about" class="text-sm text-stone-400 hover:text-white transition">About</a>
        <a href="#" class="rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium hover:bg-amber-500 transition">Reserve a Table</a>
      </div>
    </nav>
  </header>
  <main>
    <section class="relative pt-32 pb-20 px-6 text-center">
      <h1 class="font-display text-5xl md:text-7xl">Fine Dining<br>Redefined</h1>
      <p class="mt-6 text-lg text-stone-400">A culinary experience like no other</p>
    </section>
    <section id="menu" class="py-20 px-6"><div class="max-w-4xl mx-auto"><h2 class="font-display text-3xl text-center mb-12">Our Menu</h2></div></section>
    <section id="about" class="py-20 px-6 bg-stone-900/50"><div class="max-w-4xl mx-auto"><h2 class="font-display text-3xl text-center mb-8">Our Story</h2></div></section>
  </main>
  <footer class="py-12 px-6 border-t border-white/5 text-center text-sm text-stone-500">&copy; 2026 Restaurant</footer>
</body>
</html>`,
    },
  },
  {
    id: 'agency',
    name: 'Agency',
    description: 'Creative agency with case studies, team, services, and contact',
    icon: '🏢',
    category: 'Business',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Agency</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>body { font-family: 'Inter', sans-serif; }</style>
</head>
<body class="bg-black text-white">
  <header class="fixed inset-x-0 top-0 z-50 bg-black/80 backdrop-blur-md border-b border-white/5">
    <nav class="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
      <span class="text-xl font-bold tracking-tight">AGENCY</span>
      <div class="hidden md:flex items-center gap-8">
        <a href="#work" class="text-sm text-gray-400 hover:text-white transition">Work</a>
        <a href="#services" class="text-sm text-gray-400 hover:text-white transition">Services</a>
        <a href="#team" class="text-sm text-gray-400 hover:text-white transition">Team</a>
        <a href="#contact" class="text-sm text-gray-400 hover:text-white transition">Contact</a>
      </div>
    </nav>
  </header>
  <main>
    <section class="pt-32 pb-20 px-6"><div class="max-w-7xl mx-auto"><h1 class="text-6xl md:text-8xl font-extrabold leading-none">We build<br>digital<br><span class="bg-gradient-to-r from-violet-400 to-pink-500 bg-clip-text text-transparent">experiences</span></h1></div></section>
    <section id="work" class="py-20 px-6 bg-gray-950"><div class="max-w-7xl mx-auto"><h2 class="text-3xl font-bold mb-12">Selected Work</h2></div></section>
    <section id="services" class="py-20 px-6"><div class="max-w-7xl mx-auto"><h2 class="text-3xl font-bold mb-12">Services</h2></div></section>
    <section id="team" class="py-20 px-6 bg-gray-950"><div class="max-w-7xl mx-auto"><h2 class="text-3xl font-bold mb-12">Our Team</h2></div></section>
    <section id="contact" class="py-20 px-6"><div class="max-w-3xl mx-auto text-center"><h2 class="text-3xl font-bold mb-4">Let's work together</h2></div></section>
  </main>
  <footer class="py-12 px-6 border-t border-white/5 text-center text-sm text-gray-500">&copy; 2026 Agency. All rights reserved.</footer>
</body>
</html>`,
    },
  },
  {
    id: 'blank',
    name: 'Blank',
    description: 'Start from scratch — describe exactly what you want',
    icon: '✨',
    category: 'Other',
    files: {},
  },
]
