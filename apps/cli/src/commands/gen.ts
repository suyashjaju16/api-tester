import chalk from 'chalk';
import ora from 'ora';
import { resolve } from 'path';
import { writeFileSync, ensureDirSync } from 'fs-extra';
import { OpenAPIParser } from '@api-tester/openapi-core';
import { OpenAIAdapter, FallbackTestGenerator, JestTestEmitter, MochaTestEmitter, type LLMConfig } from '@api-tester/testgen';
import { config } from 'dotenv';

export async function genCommand(specPath: string, options: { out: string; framework: string; llm: boolean }) {
  config(); // Load environment variables
  
  const spinner = ora('Generating test files...').start();
  
  try {
    const parser = new OpenAPIParser();
    await parser.parseSpec(resolve(specPath));
    const normalizedSpec = parser.normalizeSpec();
    
    let testPlan;
    
    if (options.llm && process.env.OPENAI_API_KEY) {
      spinner.text = 'Generating tests with LLM...';
      
      const llmConfig: LLMConfig = {
        provider: 'openai',
        model: process.env.OPENAI_MODEL || 'gpt-4',
        apiKey: process.env.OPENAI_API_KEY,
        baseURL: process.env.OPENAI_BASE_URL,
        temperature: parseFloat(process.env.OPENAI_TEMPERATURE || '0.1'),
        maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '4000'),
      };
      
      const llmAdapter = new OpenAIAdapter(llmConfig);
      testPlan = await llmAdapter.generateTestPlan(normalizedSpec);
    } else {
      spinner.text = 'Generating tests with fallback generator...';
      const fallbackGenerator = new FallbackTestGenerator();
      testPlan = fallbackGenerator.generateTestPlan(normalizedSpec);
    }
    
    // Ensure output directory exists
    ensureDirSync(resolve(options.out));
    
    // Choose test emitter based on framework
    const emitter = options.framework === 'mocha' ? new MochaTestEmitter() : new JestTestEmitter();
    
    // Generate test files
    const testContent = emitter.emitTestSuite(testPlan);
    const testFileName = `api-tests.${options.framework === 'mocha' ? 'js' : 'test.js'}`;
    const testFilePath = resolve(options.out, testFileName);
    
    writeFileSync(testFilePath, testContent);
    
    // Generate package.json for test dependencies
    const packageJson = {
      name: 'api-tests',
      version: '1.0.0',
      description: 'Generated API tests',
      scripts: {
        test: options.framework === 'mocha' ? 'mocha api-tests.js' : 'jest api-tests.test.js',
        'test:watch': options.framework === 'mocha' ? 'mocha --watch api-tests.js' : 'jest --watch api-tests.test.js',
      },
      devDependencies: {
        [options.framework]: options.framework === 'mocha' ? '^10.2.0' : '^29.7.0',
        supertest: '^6.3.3',
        ...(options.framework === 'mocha' ? { chai: '^4.3.7' } : {}),
      },
    };
    
    writeFileSync(resolve(options.out, 'package.json'), JSON.stringify(packageJson, null, 2));
    
    // Generate jest.config.js if using Jest
    if (options.framework === 'jest') {
      const jestConfig = {
        testEnvironment: 'node',
        testMatch: ['**/*.test.js'],
        collectCoverage: true,
        coverageDirectory: 'coverage',
        coverageReporters: ['text', 'lcov', 'html'],
        testTimeout: 30000,
      };
      
      writeFileSync(resolve(options.out, 'jest.config.js'), `module.exports = ${JSON.stringify(jestConfig, null, 2)};`);
    }
    
    // Generate mock-app.js for testing
    const mockAppContent = `const express = require('express');
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Basic health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Mock server is running' });
});

// Generic mock endpoints for testing
// These will be overridden by the actual mock server when running tests

// Users endpoints
app.get('/users', (req, res) => {
  res.status(200).json([
    { id: '1', name: 'John Doe', email: 'john@example.com', age: 30 },
    { id: '2', name: 'Jane Smith', email: 'jane@example.com', age: 25 }
  ]);
});

app.post('/users', (req, res) => {
  const { name, email, age } = req.body;
  if (!name || !email) {
    return res.status(400).json({ message: 'Name and email are required' });
  }
  res.status(201).json({ id: '3', name, email, age });
});

app.get('/users/:userId', (req, res) => {
  const { userId } = req.params;
  res.status(200).json({ id: userId, name: 'John Doe', email: 'john@example.com', age: 30 });
});

app.put('/users/:userId', (req, res) => {
  const { userId } = req.params;
  res.status(200).json({ id: userId, ...req.body });
});

app.delete('/users/:userId', (req, res) => {
  res.status(204).send();
});

// Products endpoints
app.get('/products', (req, res) => {
  res.status(200).json([
    { id: '1', name: 'Product 1', price: 29.99, description: 'A great product' },
    { id: '2', name: 'Product 2', price: 49.99, description: 'Another great product' }
  ]);
});

app.get('/products/:productId', (req, res) => {
  const { productId } = req.params;
  res.status(200).json({ id: productId, name: 'Product 1', price: 29.99, description: 'A great product' });
});

// E-commerce endpoints
app.get('/products', (req, res) => {
  res.status(200).json({
    products: [
      { id: '1', name: 'Laptop', price: 999.99, category_id: 'electronics', stock: 10 },
      { id: '2', name: 'Phone', price: 699.99, category_id: 'electronics', stock: 25 }
    ],
    pagination: { page: 1, limit: 20, total: 2, total_pages: 1 },
    total: 2
  });
});

app.post('/products', (req, res) => {
  const { name, price, category_id, stock } = req.body;
  if (!name || !price || !category_id || stock === undefined) {
    return res.status(400).json({ message: 'Missing required fields' });
  }
  res.status(201).json({ id: '3', name, price, category_id, stock, created_at: new Date().toISOString() });
});

app.get('/products/:productId', (req, res) => {
  const { productId } = req.params;
  res.status(200).json({ 
    id: productId, 
    name: 'Laptop', 
    price: 999.99, 
    category_id: 'electronics', 
    stock: 10,
    created_at: new Date().toISOString()
  });
});

app.put('/products/:productId', (req, res) => {
  const { productId } = req.params;
  res.status(200).json({ id: productId, ...req.body, updated_at: new Date().toISOString() });
});

app.delete('/products/:productId', (req, res) => {
  res.status(204).send();
});

// Categories endpoints
app.get('/categories', (req, res) => {
  res.status(200).json([
    { id: '1', name: 'Electronics', description: 'Electronic devices' },
    { id: '2', name: 'Clothing', description: 'Clothing items' }
  ]);
});

app.post('/categories', (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ message: 'Name is required' });
  }
  res.status(201).json({ id: '3', name, description, created_at: new Date().toISOString() });
});

app.get('/categories/:categoryId', (req, res) => {
  const { categoryId } = req.params;
  res.status(200).json({ id: categoryId, name: 'Electronics', description: 'Electronic devices' });
});

// Orders endpoints
app.get('/orders', (req, res) => {
  res.status(200).json({
    orders: [
      { id: '1', user_id: '1', total: 999.99, status: 'pending' },
      { id: '2', user_id: '2', total: 699.99, status: 'completed' }
    ],
    pagination: { page: 1, limit: 20, total: 2, total_pages: 1 }
  });
});

app.post('/orders', (req, res) => {
  const { items, shipping_address } = req.body;
  if (!items || !shipping_address) {
    return res.status(400).json({ message: 'Items and shipping address are required' });
  }
  res.status(201).json({ id: '3', user_id: '1', items, shipping_address, total: 999.99, status: 'pending' });
});

app.get('/orders/:orderId', (req, res) => {
  const { orderId } = req.params;
  res.status(200).json({ 
    id: orderId, 
    user_id: '1', 
    total: 999.99, 
    status: 'pending',
    created_at: new Date().toISOString()
  });
});

// Reviews endpoints
app.get('/products/:productId/reviews', (req, res) => {
  const { productId } = req.params;
  res.status(200).json({
    reviews: [
      { id: '1', product_id: productId, user_id: '1', rating: 5, comment: 'Great product!' }
    ],
    pagination: { page: 1, limit: 10, total: 1, total_pages: 1 },
    average_rating: 5.0
  });
});

app.post('/products/:productId/reviews', (req, res) => {
  const { productId } = req.params;
  const { rating, comment } = req.body;
  if (!rating || !comment) {
    return res.status(400).json({ message: 'Rating and comment are required' });
  }
  res.status(201).json({ 
    id: '2', 
    product_id: productId, 
    user_id: '1', 
    rating, 
    comment,
    created_at: new Date().toISOString()
  });
});

// Comments endpoints
app.get('/comments/:commentId', (req, res) => {
  const { commentId } = req.params;
  res.status(200).json({ 
    id: commentId, 
    post_id: '1', 
    author_name: 'John Doe', 
    content: 'Great post!',
    created_at: new Date().toISOString()
  });
});

app.put('/comments/:commentId', (req, res) => {
  const { commentId } = req.params;
  res.status(200).json({ id: commentId, ...req.body, updated_at: new Date().toISOString() });
});

app.delete('/comments/:commentId', (req, res) => {
  res.status(204).send();
});

// Tags endpoints
app.get('/tags', (req, res) => {
  res.status(200).json([
    { name: 'technology', posts_count: 5 },
    { name: 'programming', posts_count: 3 }
  ]);
});

app.post('/tags', (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ message: 'Name is required' });
  }
  res.status(201).json({ name, description, posts_count: 0, created_at: new Date().toISOString() });
});

app.get('/tags/:tagName', (req, res) => {
  const { tagName } = req.params;
  res.status(200).json({ name: tagName, posts_count: 5, created_at: new Date().toISOString() });
});

// Posts endpoints
app.get('/posts', (req, res) => {
  res.status(200).json({
    posts: [
      { id: '1', title: 'Sample Post', content: 'This is a sample post', status: 'published' }
    ],
    pagination: { page: 1, limit: 10, total: 1, total_pages: 1 }
  });
});

app.post('/posts', (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required' });
  }
  res.status(201).json({ 
    id: '2', 
    title, 
    content, 
    author_id: '1', 
    status: 'draft',
    created_at: new Date().toISOString()
  });
});

app.get('/posts/:postId', (req, res) => {
  const { postId } = req.params;
  res.status(200).json({ 
    id: postId, 
    title: 'Sample Post', 
    content: 'This is a sample post', 
    status: 'published',
    created_at: new Date().toISOString()
  });
});

app.put('/posts/:postId', (req, res) => {
  const { postId } = req.params;
  res.status(200).json({ id: postId, ...req.body, updated_at: new Date().toISOString() });
});

app.delete('/posts/:postId', (req, res) => {
  res.status(204).send();
});

app.post('/posts/:postId/publish', (req, res) => {
  const { postId } = req.params;
  res.status(200).json({ 
    id: postId, 
    title: 'Sample Post', 
    content: 'This is a sample post', 
    status: 'published',
    published_at: new Date().toISOString()
  });
});

// Posts comments endpoints
app.get('/posts/:postId/comments', (req, res) => {
  const { postId } = req.params;
  res.status(200).json({
    comments: [
      { id: '1', post_id: postId, author_name: 'John Doe', content: 'Great post!' }
    ],
    pagination: { page: 1, limit: 20, total: 1, total_pages: 1 }
  });
});

app.post('/posts/:postId/comments', (req, res) => {
  const { postId } = req.params;
  const { author_name, content } = req.body;
  if (!author_name || !content) {
    return res.status(400).json({ message: 'Author name and content are required' });
  }
  res.status(201).json({ 
    id: '2', 
    post_id: postId, 
    author_name, 
    content,
    created_at: new Date().toISOString()
  });
});

// Authors endpoints
app.get('/authors', (req, res) => {
  res.status(200).json([
    { id: '1', name: 'John Doe', email: 'john@example.com', posts_count: 5 }
  ]);
});

app.get('/authors/:authorId', (req, res) => {
  const { authorId } = req.params;
  res.status(200).json({ 
    id: authorId, 
    name: 'John Doe', 
    email: 'john@example.com', 
    posts_count: 5,
    created_at: new Date().toISOString()
  });
});

// Media endpoints
app.post('/media', (req, res) => {
  res.status(201).json({ 
    id: '1', 
    filename: 'test.jpg', 
    url: 'https://example.com/test.jpg', 
    type: 'image',
    size: 1024,
    created_at: new Date().toISOString()
  });
});

app.get('/media/:mediaId', (req, res) => {
  const { mediaId } = req.params;
  res.status(200).json({ 
    id: mediaId, 
    filename: 'test.jpg', 
    url: 'https://example.com/test.jpg', 
    type: 'image',
    size: 1024,
    created_at: new Date().toISOString()
  });
});

app.delete('/media/:mediaId', (req, res) => {
  res.status(204).send();
});

// Financial/Banking endpoints
app.get('/accounts', (req, res) => {
  res.status(200).json([
    { id: '1', account_number: '1234567890', type: 'checking', balance: 1000.00, currency: 'USD', status: 'active' }
  ]);
});

app.post('/accounts', (req, res) => {
  const { type, initial_deposit } = req.body;
  if (!type) {
    return res.status(400).json({ message: 'Account type is required' });
  }
  res.status(201).json({ 
    id: '2', 
    account_number: '0987654321', 
    type, 
    balance: initial_deposit || 0, 
    currency: 'USD', 
    status: 'active',
    created_at: new Date().toISOString()
  });
});

app.get('/accounts/:accountId', (req, res) => {
  const { accountId } = req.params;
  res.status(200).json({ 
    id: accountId, 
    account_number: '1234567890', 
    type: 'checking', 
    balance: 1000.00, 
    currency: 'USD', 
    status: 'active',
    created_at: new Date().toISOString()
  });
});

app.get('/accounts/:accountId/balance', (req, res) => {
  const { accountId } = req.params;
  res.status(200).json({
    account_id: accountId,
    balance: 1000.00,
    currency: 'USD',
    last_updated: new Date().toISOString()
  });
});

app.get('/transactions', (req, res) => {
  res.status(200).json({
    transactions: [
      { id: '1', account_id: '1', amount: 100.00, type: 'deposit', status: 'completed' }
    ],
    pagination: { page: 1, limit: 20, total: 1, total_pages: 1 }
  });
});

app.get('/transactions/:transactionId', (req, res) => {
  const { transactionId } = req.params;
  res.status(200).json({ 
    id: transactionId, 
    account_id: '1', 
    amount: 100.00, 
    type: 'deposit', 
    status: 'completed',
    created_at: new Date().toISOString()
  });
});

app.post('/payments/transfer', (req, res) => {
  const { from_account_id, to_account_id, amount, description } = req.body;
  if (!from_account_id || !to_account_id || !amount || !description) {
    return res.status(400).json({ message: 'All transfer fields are required' });
  }
  res.status(201).json({ 
    id: '1', 
    from_account_id, 
    to_account_id, 
    amount, 
    type: 'transfer', 
    status: 'completed',
    created_at: new Date().toISOString()
  });
});

app.post('/payments/bill', (req, res) => {
  const { account_id, payee, amount, description } = req.body;
  if (!account_id || !payee || !amount || !description) {
    return res.status(400).json({ message: 'All payment fields are required' });
  }
  res.status(201).json({ 
    id: '2', 
    account_id, 
    amount, 
    type: 'payment', 
    status: 'completed',
    created_at: new Date().toISOString()
  });
});

app.get('/cards', (req, res) => {
  res.status(200).json([
    { id: '1', card_number: '****1234', type: 'debit', status: 'active', expiry_date: '2025-12-31' }
  ]);
});

app.post('/cards', (req, res) => {
  const { type, account_id } = req.body;
  if (!type || !account_id) {
    return res.status(400).json({ message: 'Card type and account ID are required' });
  }
  res.status(201).json({ 
    id: '2', 
    card_number: '****5678', 
    type, 
    account_id, 
    status: 'active', 
    expiry_date: '2025-12-31',
    created_at: new Date().toISOString()
  });
});

app.get('/cards/:cardId', (req, res) => {
  const { cardId } = req.params;
  res.status(200).json({ 
    id: cardId, 
    card_number: '****1234', 
    type: 'debit', 
    status: 'active', 
    expiry_date: '2025-12-31',
    created_at: new Date().toISOString()
  });
});

app.put('/cards/:cardId', (req, res) => {
  const { cardId } = req.params;
  res.status(200).json({ id: cardId, ...req.body, updated_at: new Date().toISOString() });
});

// User Management endpoints
app.post('/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(401).json({ message: 'Invalid credentials' });
  }
  res.status(200).json({
    access_token: 'mock-jwt-token',
    refresh_token: 'mock-refresh-token',
    expires_in: 3600,
    user: { id: '1', email, first_name: 'John', last_name: 'Doe' }
  });
});

app.post('/auth/logout', (req, res) => {
  res.status(200).json({ message: 'Successfully logged out' });
});

app.post('/auth/register', (req, res) => {
  const { email, password, first_name, last_name } = req.body;
  if (!email || !password || !first_name || !last_name) {
    return res.status(400).json({ message: 'All fields are required' });
  }
  res.status(201).json({ 
    id: '2', 
    email, 
    first_name, 
    last_name, 
    role: 'user', 
    status: 'active',
    created_at: new Date().toISOString()
  });
});

app.get('/users', (req, res) => {
  res.status(200).json({
    users: [
      { id: '1', email: 'john@example.com', first_name: 'John', last_name: 'Doe', role: 'user', status: 'active' }
    ],
    pagination: { page: 1, limit: 20, total: 1, total_pages: 1 }
  });
});

app.get('/users/:userId', (req, res) => {
  const { userId } = req.params;
  res.status(200).json({ 
    id: userId, 
    email: 'john@example.com', 
    first_name: 'John', 
    last_name: 'Doe', 
    role: 'user', 
    status: 'active',
    created_at: new Date().toISOString()
  });
});

app.put('/users/:userId', (req, res) => {
  const { userId } = req.params;
  res.status(200).json({ id: userId, ...req.body, updated_at: new Date().toISOString() });
});

app.delete('/users/:userId', (req, res) => {
  res.status(204).send();
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Something went wrong!' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint not found' });
});

module.exports = { app };`;
    
    writeFileSync(resolve(options.out, 'mock-app.js'), mockAppContent);
    
    spinner.stop();
    
    console.log(chalk.green('✅ Test files generated successfully!'));
    console.log(chalk.blue(`📋 Total tests: ${testPlan.summary.totalTests}`));
    console.log(chalk.blue(`🧪 Framework: ${options.framework}`));
    console.log(chalk.blue(`📁 Output directory: ${resolve(options.out)}`));
    console.log(chalk.blue(`📄 Test file: ${testFileName}`));
    
    console.log(chalk.yellow('\n📝 Next steps:'));
    console.log(chalk.gray(`   1. cd ${resolve(options.out)}`));
    console.log(chalk.gray(`   2. npm install`));
    console.log(chalk.gray(`   3. npm test`));
    
    if (!options.llm || !process.env.OPENAI_API_KEY) {
      console.log(chalk.yellow('\n💡 Tip: Set OPENAI_API_KEY environment variable to use LLM-powered test generation'));
    }
  } catch (error) {
    spinner.stop();
    console.error(chalk.red('❌ Failed to generate test files:'));
    console.error(chalk.red(error instanceof Error ? error.message : 'Unknown error'));
    process.exit(1);
  }
}
