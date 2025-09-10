# API Testing Examples

This directory contains various OpenAPI specification examples to test the API testing tool with different scenarios and complexity levels.

## Available Examples

### 1. **petstore.json** (Original)
- **Complexity**: Medium
- **Features**: Pet store API with pets, orders, users
- **Use Case**: Standard OpenAPI example with CRUD operations
- **Endpoints**: 20 endpoints
- **Authentication**: API Key

### 2. **simple-api.json** (New)
- **Complexity**: Low
- **Features**: Basic user and product management
- **Use Case**: Quick testing, learning, and debugging
- **Endpoints**: 6 endpoints
- **Authentication**: None

### 3. **ecommerce-api.json** (New)
- **Complexity**: High
- **Features**: Complete e-commerce platform
- **Use Case**: Testing complex business logic and workflows
- **Endpoints**: 15+ endpoints
- **Authentication**: JWT Bearer Token
- **Key Features**:
  - Product catalog with categories and reviews
  - User management and authentication
  - Order processing and payment handling
  - Advanced filtering and pagination
  - File uploads and media management

### 4. **user-management-api.json** (New)
- **Complexity**: High
- **Features**: Comprehensive user management system
- **Use Case**: Testing authentication, authorization, and user workflows
- **Endpoints**: 15+ endpoints
- **Authentication**: JWT Bearer Token
- **Key Features**:
  - User registration, login, and password management
  - Role-based access control
  - Session management
  - Password reset and security features
  - User profile management

### 5. **blog-api.json** (New)
- **Complexity**: High
- **Features**: Content management system
- **Use Case**: Testing content workflows and media handling
- **Endpoints**: 20+ endpoints
- **Authentication**: JWT Bearer Token
- **Key Features**:
  - Blog post management with drafts and publishing
  - Comment system with moderation
  - Tag and category management
  - Media file uploads
  - Author profiles and statistics
  - Advanced search and filtering

### 6. **financial-api.json** (New)
- **Complexity**: High
- **Features**: Banking and financial services
- **Use Case**: Testing financial workflows and security
- **Endpoints**: 12+ endpoints
- **Authentication**: JWT Bearer Token
- **Key Features**:
  - Account management (checking, savings, business)
  - Transaction history and processing
  - Money transfers between accounts
  - Bill payments
  - Card management (debit/credit)
  - Balance inquiries

## Testing Scenarios

### Basic Testing
Use `simple-api.json` for:
- Quick smoke tests
- Learning the tool
- Debugging issues
- Demonstrating basic functionality

### Standard Testing
Use `petstore.json` for:
- Standard CRUD operations
- API key authentication
- Moderate complexity testing
- Reference implementation

### Advanced Testing
Use the new complex APIs for:
- **E-commerce workflows**: Product browsing → Add to cart → Checkout → Payment
- **User management**: Registration → Login → Profile management → Password reset
- **Content management**: Create post → Add comments → Manage media → Publish
- **Financial operations**: Account creation → Transfer money → Pay bills → Check balance

## Test Case Generation

Each API will generate different types of test cases:

### Simple API
- Basic CRUD operations
- Parameter validation
- Error handling

### Complex APIs
- **Happy path scenarios**: Successful operations
- **Error scenarios**: Invalid data, missing fields, unauthorized access
- **Edge cases**: Boundary values, special characters
- **Security tests**: Authentication, authorization, input validation
- **Business logic tests**: Complex workflows and state transitions

## Usage Tips

1. **Start Simple**: Begin with `simple-api.json` to understand the tool
2. **Progressive Complexity**: Move to `petstore.json`, then try the complex APIs
3. **Focus Areas**: Each API tests different aspects:
   - **Simple**: Basic functionality
   - **Petstore**: Standard patterns
   - **E-commerce**: Business workflows
   - **User Management**: Security and authentication
   - **Blog**: Content and media handling
   - **Financial**: Sensitive data and transactions

4. **Mock Server**: All APIs work with the mock server for realistic testing
5. **Test Coverage**: Complex APIs will generate more comprehensive test suites

## File Sizes and Performance

- **simple-api.json**: ~3KB - Fastest to process
- **petstore.json**: ~8KB - Standard processing time
- **Complex APIs**: 15-25KB - Longer processing time, more test cases

Choose the appropriate API based on your testing needs and available time.

