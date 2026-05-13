const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const { defaultCategories } = require('../utils/constants');

const STOCK_DEDUCT_STATUSES = ['processing', 'shipped', 'delivered'];

const getOrderItemProductId = (item) => {
  if (!item?.product) return null;
  return item.product._id ? item.product._id.toString() : item.product.toString();
};

const getOrderItemQuantity = (item) => {
  const quantity = Number(item?.quantity);
  return Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
};

const dashboardPage = async (req, res) => {
  const [productsCount, ordersCount, usersCount] = await Promise.all([
    Product.countDocuments(),
    Order.countDocuments(),
    User.countDocuments(),
  ]);

  return res.render('admin/dashboard', {
    title: 'Admin Dashboard',
    stats: { productsCount, ordersCount, usersCount },
  });
};

const productsPage = async (req, res) => {
  await reconcileOrderStockByStatus();
  const [products, categories] = await Promise.all([
    Product.find().populate('category').sort({ createdAt: -1 }),
    Category.find().sort({ name: 1 }),
  ]);

  return res.render('admin/products', {
    title: 'Product Management',
    products,
    categories,
  });
};

const createProduct = async (req, res) => {
  const payload = {
    ...req.body,
    price: Number(req.body.price),
    stock: Number(req.body.stock),
  };
  if (req.file) {
    payload.image = `/uploads/${req.file.filename}`;
  }

  await Product.create(payload);
  return res.redirect('/admin/products');
};

const updateProduct = async (req, res) => {
  const payload = {
    ...req.body,
    price: Number(req.body.price),
    stock: Number(req.body.stock),
  };
  if (req.file) {
    payload.image = `/uploads/${req.file.filename}`;
  }

  await Product.findByIdAndUpdate(req.params.id, payload, { runValidators: true });
  return res.redirect('/admin/products');
};

const deleteProduct = async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  return res.redirect('/admin/products');
};

const categoriesPage = async (req, res) => {
  const categories = await Category.find().sort({ name: 1 });
  return res.render('admin/categories', {
    title: 'Category Management',
    categories,
    defaults: defaultCategories,
  });
};

const createCategory = async (req, res) => {
  const { name, slug } = req.body;
  await Category.create({ name, slug });
  return res.redirect('/admin/categories');
};

const deleteCategory = async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  return res.redirect('/admin/categories');
};

const ordersPage = async (req, res) => {
  await reconcileOrderStockByStatus();
  const orders = await Order.find().populate('user').sort({ createdAt: -1 });
  return res.render('admin/orders', {
    title: 'Order Management',
    orders,
    error: req.query.error || null,
    success: req.query.success || null,
  });
};

const deductStockForDeliveredOrder = async (order) => {
  const successfulDecrements = [];

  for (const item of order.items) {
    const productId = getOrderItemProductId(item);
    const quantity = getOrderItemQuantity(item);

    if (!productId || !quantity) {
      for (const decremented of successfulDecrements) {
        await Product.updateOne({ _id: decremented.productId }, { $inc: { stock: decremented.quantity } });
      }
      return { ok: false, itemName: item?.name || 'Unknown item' };
    }

    const productExists = await Product.findById(productId).select('_id');
    if (!productExists) {
      for (const decremented of successfulDecrements) {
        await Product.updateOne({ _id: decremented.productId }, { $inc: { stock: decremented.quantity } });
      }
      return { ok: false, itemName: item.name };
    }

    const updated = await Product.findOneAndUpdate(
      { _id: productId, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { new: true }
    );

    if (!updated) {
      for (const decremented of successfulDecrements) {
        await Product.updateOne({ _id: decremented.productId }, { $inc: { stock: decremented.quantity } });
      }
      return { ok: false, itemName: item.name };
    }

    successfulDecrements.push({ productId, quantity });
  }

  return { ok: true };
};

const restoreStockForCancelledOrder = async (order) => {
  for (const item of order.items) {
    const productId = getOrderItemProductId(item);
    const quantity = getOrderItemQuantity(item);

    if (!productId || !quantity) {
      return { ok: false, itemName: item?.name || 'Unknown item' };
    }

    const productExists = await Product.findById(productId).select('_id');
    if (!productExists) {
      return { ok: false, itemName: item.name };
    }

    await Product.updateOne({ _id: productId }, { $inc: { stock: quantity } });
  }

  return { ok: true };
};

const reconcileOrderStockByStatus = async () => {
  const ordersToSync = await Order.find({
    $or: [
      {
        status: { $in: STOCK_DEDUCT_STATUSES },
        $or: [{ stockDeducted: false }, { stockDeducted: { $exists: false } }],
      },
      { status: 'cancelled', stockDeducted: true },
    ],
  });

  for (const order of ordersToSync) {
    if (STOCK_DEDUCT_STATUSES.includes(order.status) && !order.stockDeducted) {
      const stockResult = await deductStockForDeliveredOrder(order);
      if (stockResult.ok) {
        order.stockDeducted = true;
        await order.save();
      }
      continue;
    }

    if (order.status === 'cancelled' && order.stockDeducted) {
      const restoreResult = await restoreStockForCancelledOrder(order);
      if (restoreResult.ok) {
        order.stockDeducted = false;
        await order.save();
      }
    }
  }
};

const updateOrderStatus = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    const message = encodeURIComponent('Order not found');
    return res.redirect(`/admin/orders?error=${message}`);
  }

  const newStatus = req.body.status;

  if (STOCK_DEDUCT_STATUSES.includes(newStatus) && !order.stockDeducted) {
    const stockResult = await deductStockForDeliveredOrder(order);
    if (!stockResult.ok) {
      const message = encodeURIComponent(`Insufficient stock for ${stockResult.itemName}`);
      return res.redirect(`/admin/orders?error=${message}`);
    }

    order.stockDeducted = true;
  }

  if (newStatus === 'cancelled' && order.stockDeducted) {
    const restoreResult = await restoreStockForCancelledOrder(order);
    if (!restoreResult.ok) {
      const message = encodeURIComponent(`Unable to restore stock for ${restoreResult.itemName}`);
      return res.redirect(`/admin/orders?error=${message}`);
    }

    order.stockDeducted = false;
  }

  order.status = newStatus;
  await order.save();
  await reconcileOrderStockByStatus();
  const success = encodeURIComponent('Order status updated successfully');
  return res.redirect(`/admin/orders?success=${success}`);
};

const usersPage = async (req, res) => {
  await reconcileOrderStockByStatus();
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  return res.render('admin/users', { title: 'User Management', users });
};

const apiAdminProducts = async (req, res) => {
  await reconcileOrderStockByStatus();
  const products = await Product.find().populate('category').sort({ createdAt: -1 });
  return res.json(products);
};

const apiAdminOrders = async (req, res) => {
  await reconcileOrderStockByStatus();
  const orders = await Order.find().populate('user').sort({ createdAt: -1 });
  return res.json(orders);
};

const apiAdminUsers = async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  return res.json(users);
};

const apiCreateProduct = async (req, res) => {
  const payload = {
    ...req.body,
    price: Number(req.body.price),
    stock: Number(req.body.stock),
  };
  if (req.file) {
    payload.image = `/uploads/${req.file.filename}`;
  }
  const product = await Product.create(payload);
  return res.status(201).json(product);
};

const apiUpdateProduct = async (req, res) => {
  const payload = {
    ...req.body,
    price: Number(req.body.price),
    stock: Number(req.body.stock),
  };
  if (req.file) {
    payload.image = `/uploads/${req.file.filename}`;
  }
  const product = await Product.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  return res.json(product);
};

const apiDeleteProduct = async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  return res.json({ message: 'Product deleted' });
};

const apiGetCategories = async (req, res) => {
  const categories = await Category.find().sort({ name: 1 });
  return res.json(categories);
};

const apiCreateCategory = async (req, res) => {
  const category = await Category.create(req.body);
  return res.status(201).json(category);
};

const apiDeleteCategory = async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) {
    return res.status(404).json({ message: 'Category not found' });
  }
  return res.json({ message: 'Category deleted' });
};

const apiUpdateOrderStatus = async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    return res.status(404).json({ message: 'Order not found' });
  }

  const newStatus = req.body.status;

  if (STOCK_DEDUCT_STATUSES.includes(newStatus) && !order.stockDeducted) {
    const stockResult = await deductStockForDeliveredOrder(order);
    if (!stockResult.ok) {
      return res.status(400).json({ message: `Insufficient stock for ${stockResult.itemName}` });
    }

    order.stockDeducted = true;
  }

  if (newStatus === 'cancelled' && order.stockDeducted) {
    const restoreResult = await restoreStockForCancelledOrder(order);
    if (!restoreResult.ok) {
      return res.status(400).json({ message: `Unable to restore stock for ${restoreResult.itemName}` });
    }

    order.stockDeducted = false;
  }

  order.status = newStatus;
  await order.save();
  await reconcileOrderStockByStatus();

  return res.json(order);
};

const apiGetDashboardStats = async (req, res) => {
  const [productsCount, ordersCount, usersCount] = await Promise.all([
    Product.countDocuments(),
    Order.countDocuments(),
    User.countDocuments(),
  ]);
  return res.json({ productsCount, ordersCount, usersCount });
};

module.exports = {
  dashboardPage,
  productsPage,
  createProduct,
  updateProduct,
  deleteProduct,
  categoriesPage,
  createCategory,
  deleteCategory,
  ordersPage,
  updateOrderStatus,
  usersPage,
  apiAdminProducts,
  apiAdminOrders,
  apiAdminUsers,
  apiCreateProduct,
  apiUpdateProduct,
  apiDeleteProduct,
  apiGetCategories,
  apiCreateCategory,
  apiDeleteCategory,
  apiUpdateOrderStatus,
  apiGetDashboardStats,
};
