# Hành Trình Kết Nối Azure DevOps API: Từ Manual Testing Đến Automation Paradise

*Hồi ký của một Senior QA trong dự án DemoQA - Khi công nghệ gặp gỡ thực tế*

---

## Lời Mở Đầu: Cuộc Khủng Hoảng Test Case

Mùa hè năm 2025, tôi ngồi nhìn màn hình Azure DevOps với 63 user stories đang chờ test cases. Mỗi story cần 5-8 test cases, mỗi case tốn 15-20 phút để viết và format đúng chuẩn. Tính nhanh: 63 × 6 × 17 phút = **107 giờ làm việc**. Với team QA 3 người, điều này có nghĩa là gần **2 tuần** chỉ để viết test cases, chưa kể đến việc thực sự test hay viết automation.

Đây không phải lần đầu tiên tôi đối mặt với vấn đề này. Sprint trước cũng vậy. Sprint trước nữa cũng vậy. Tôi biết mình cần một giải pháp căn bản, không phải là làm việc nhiều giờ hơn hay thuê thêm người. Tôi cần **automation**. Nhưng không phải automation testing, mà là automation cho chính việc tạo test cases.

Và câu chuyện này bắt đầu từ một API key - Azure DevOps REST API.

### Tại Sao Phải Là Azure DevOps?

Câu hỏi đầu tiên team tôi đặt ra: "Tại sao phải tích hợp với Azure DevOps? Tại sao không dùng Excel hay Google Sheets?"

Câu trả lời nằm ở **traceability** và **single source of truth**. Trong một tổ chức enterprise, test cases không tồn tại độc lập. Chúng phải:

- **Link với User Stories**: Biết story nào được test bởi case nào
- **Link với Test Runs**: Track execution history và results
- **Link với Bugs**: Từ test failure đến bug report seamlessly
- **Visible cho stakeholders**: PO, BA, Developers đều xem được trên cùng 1 platform
- **Audit trail**: Ai tạo, khi nào, thay đổi gì - tất cả được log

Excel không cho bạn những thứ này. Azure DevOps thì có. Và khi bạn có hàng trăm test cases, hàng nghìn test runs, việc quản lý trở nên critical. Đó là lý do tại sao **kết nối với Azure DevOps API** trở thành bước đầu tiên và quan trọng nhất trong hành trình automation của tôi.

---

## Chương 1: Khám Phá Azure DevOps API - The Gateway

### Hiểu Bản Chất: Azure DevOps Là Gì?

Trước khi nhảy vào code, tôi dành thời gian để hiểu Azure DevOps không chỉ như một user, mà như một developer. Azure DevOps là một **ecosystem** gồm nhiều services:

- **Azure Repos**: Git repositories
- **Azure Pipelines**: CI/CD automation
- **Azure Boards**: Work item tracking (User Stories, Tasks, Bugs)
- **Azure Test Plans**: Test management (Test Cases, Test Suites, Test Runs)
- **Azure Artifacts**: Package management

Điều mà tôi cần là **Azure Boards** (để đọc User Stories) và **Azure Test Plans** (để tạo Test Cases). Và cả hai đều expose qua **REST APIs** - nghĩa là tôi có thể interact với chúng bằng HTTP requests.

### Bước 1: Thu Thập Thông Tin Cần Thiết

Để kết nối với Azure DevOps, tôi cần 3 thông tin quan trọng:

**1. Organization Name**

Đây là phần trong URL của Azure DevOps. Ví dụ: `https://dev.azure.com/mycompany` thì organization là `mycompany`.

Cách tìm:
- Đăng nhập Azure DevOps
- Nhìn vào URL trên browser
- Hoặc vào Organization Settings → Overview

**2. Project Name**

Tên project chứa user stories và test cases của bạn. Ví dụ: `DemoQA-Testing`.

Cách tìm:
- Azure DevOps → Projects
- Chọn project bạn đang làm việc
- Project name hiển thị trên top bar

**3. Personal Access Token (PAT)**

Đây là **chìa khóa vàng** để authenticate với API. PAT giống như password, nhưng:
- **Có thời hạn** (30-90-365 ngày hoặc custom)
- **Có scope giới hạn** (chỉ access những gì bạn cho phép)
- **Có thể revoke** bất cứ lúc nào (security)
- **Không phải là account password** (nếu leak, revoke PAT chứ không cần đổi password)

### Bước 2: Tạo Personal Access Token - Detailed Guide

Đây là bước quan trọng nhất và cũng là nơi nhiều người mắc lỗi. Tôi sẽ hướng dẫn chi tiết từng bước:

**Step 2.1: Navigate đến Personal Access Tokens**

1. Đăng nhập Azure DevOps: `https://dev.azure.com/{your-org}`
2. Click vào **User icon** (avatar) ở góc phải trên
3. Chọn **Personal access tokens**
4. Hoặc truy cập trực tiếp: `https://dev.azure.com/{your-org}/_usersSettings/tokens`

**Step 2.2: Create New Token**

1. Click button **+ New Token**
2. Một modal dialog xuất hiện với form

**Step 2.3: Configure Token - Quan Trọng!**

**Name:** Đặt tên có ý nghĩa để sau này nhớ
- ✅ Good: "QA-Automation-TestCase-Generation"
- ✅ Good: "DemoQA-Project-API-Access"
- ❌ Bad: "Token1", "Test"

**Organization:** Chọn organization chứa project của bạn
- Thường thì auto-select organization hiện tại
- Nếu có multiple orgs, chọn đúng org

**Expiration:** Chọn thời hạn token
- **30 days**: Cho testing/development
- **90 days**: Cho production (recommended)
- **Custom**: Tùy chọn ngày cụ thể
- **Full access**: Không recommend vì security risk

💡 **Pro tip:** Set expiration trước sprint end date 1 tuần, để có thời gian renew.

**Scopes:** Đây là phần **QUAN TRỌNG NHẤT**

Scopes define quyền hạn của token. Principle: **Least privilege** - chỉ cho những quyền thực sự cần.

✅ **Required Scopes cho Test Case Automation:**

1. **Work Items: Read & Write**
   - Path: `Work Items` → Select `Read & write`
   - Tại sao: Để read User Stories và create Test Cases (test case cũng là work item)

2. **Test Management: Read, write, & manage**
   - Path: `Test Management` → Select `Read, write, & manage`
   - Tại sao: Để create test cases, add to test suites, manage test plans

❌ **Không cần:**
- Code: Read/Write (không interact với repos)
- Build: Execute (không trigger builds)
- Release: Manage (không deploy)
- Analytics: Read (không cần insights)

**Step 2.4: Create và Save Token**

1. Click **Create** button
2. Modal hiển thị token string: `52 characters alphanumeric`
3. **⚠️ CRITICAL:** Copy token NGAY. Bạn chỉ thấy nó 1 lần duy nhất!
4. Paste vào text editor hoặc password manager
5. Click **Close**

💡 **Pro tip:** Nếu quên copy token, không thể retrieve lại. Phải regenerate token mới.

### Bước 3: Setup Environment - Secure & Organized

**Step 3.1: Create Project Structure**

Trong dự án của tôi (`TestDemoQA_Playwright-refactor`), tôi tạo cấu trúc:

```
project-root/
├── .env                    # Environment variables (SECRET!)
├── .env.example            # Template cho team
├── .gitignore              # Phải ignore .env file
├── src/
│   └── azure-devops/
│       ├── ado-client.ts       # Azure DevOps connection
│       └── test-case-creator.ts
└── package.json
```

**Step 3.2: Create .env File**

Tạo file `.env` trong project root:

```bash
# Azure DevOps Configuration
AZURE_DEVOPS_ORG=mycompany
AZURE_DEVOPS_PROJECT=DemoQA-Testing
AZURE_DEVOPS_PAT=your_52_character_token_here

# Optional: API Version
AZURE_DEVOPS_API_VERSION=7.1
```

**Step 3.3: Create .env.example (Template)**

Tạo template để team members biết cần config gì:

```bash
# Azure DevOps Configuration
AZURE_DEVOPS_ORG=your-organization-name
AZURE_DEVOPS_PROJECT=your-project-name
AZURE_DEVOPS_PAT=your-personal-access-token
AZURE_DEVOPS_API_VERSION=7.1
```

**Step 3.4: Update .gitignore - SECURITY!**

Đảm bảo `.env` không bao giờ commit lên Git:

```
# Environment variables
.env
.env.local
.env.*.local

# Dependency directories
node_modules/
```

⚠️ **Warning:** Nếu accidentally commit `.env` với PAT token:
1. Immediately revoke token trong Azure DevOps
2. Create new token
3. Remove `.env` from git history (git filter-branch)
4. Update .gitignore

**Step 3.5: Install Dependencies**

```bash
npm install azure-devops-node-api dotenv typescript @types/node
```

**Giải thích packages:**

- **`azure-devops-node-api`**: Official Microsoft SDK cho Azure DevOps
  - Type-safe với TypeScript
  - Handle authentication tự động
  - Wrapper cho REST APIs
  - Version: ~12.0.0

- **`dotenv`**: Load environment variables từ .env file
  - Popular package, 40M+ downloads/week
  - Zero dependencies
  - Simple API: `require('dotenv').config()`


---

## Chương 2: Viết Code Kết Nối - From Zero To Hero

### Bước 4: Hiểu Azure DevOps Authentication Flow

Trước khi viết code, tôi cần hiểu cách Azure DevOps authenticate requests. Có 3 methods:

**Method 1: Personal Access Token (PAT)** - **Recommended ✅**
- Simple và secure
- Gửi trong HTTP header: `Authorization: Basic <base64(":PAT")>`
- Microsoft SDK handle automatically

**Method 2: OAuth 2.0**
- Complex, cần register app
- User consent flow
- Good cho third-party apps, overkill cho internal tools

**Method 3: Azure Active Directory (AAD)**
- Enterprise-grade
- Requires AAD integration
- For production systems với SSO

Cho dự án này, tôi dùng **PAT với Microsoft SDK** vì simple mà effective.

### Bước 5: Create Azure DevOps Client Class

Tôi tạo file `src/azure-devops/ado-client.ts`:

**Architecture Design:**

```
AzureDevOpsClient (class)
├── Constructor
│   ├── Load environment variables
│   ├── Create connection với PAT
│   └── Initialize Work Item Tracking API
├── getUserStory(id)
│   ├── Validate ID
│   ├── Get work item by ID
│   └── Parse và return data
├── getActiveUserStories()
│   ├── Build WIQL query
│   ├── Execute query
│   ├── Fetch work item details
│   └── Return array of stories
└── Error Handling
    ├── Authentication errors
    ├── Not found errors
    └── Permission errors
```

**Implementation Strategy:**

1. **Singleton Pattern**: Chỉ create 1 connection instance, reuse cho tất cả requests
2. **Lazy Initialization**: Chỉ connect khi method đầu tiên được gọi
3. **Error Handling**: Wrap tất cả API calls trong try-catch với meaningful errors
4. **Type Safety**: Leverage TypeScript interfaces từ SDK

### Bước 6: Understanding Work Item Tracking API

**Work Item trong Azure DevOps:**

Work Item là core entity trong Azure Boards. Mọi thứ đều là Work Item:
- User Story
- Bug
- Task
- Test Case
- Epic
- Feature

Mỗi Work Item có:
- **ID**: Unique số nguyên (ví dụ: 12345)
- **Type**: User Story, Bug, Task, Test Case...
- **Fields**: Key-value pairs
  - System fields: `System.Title`, `System.State`, `System.AssignedTo`
  - Custom fields: `Custom.BusinessValue`, `Custom.Priority`
- **Relations**: Links với work items khác
  - Parent-Child
  - Related
  - Tested By / Tests

**Work Item Tracking API Methods:**

```typescript
// Get single work item
await witApi.getWorkItem(id, fields?, asOf?, expand?)

// Query work items using WIQL
await witApi.queryByWiql(wiql, project?, team?)

// Create work item
await witApi.createWorkItem(document, project, type)

// Update work item
await witApi.updateWorkItem(document, id)
```

### Bước 7: WIQL - Work Item Query Language Deep Dive

**WIQL là gì?**

WIQL (Work Item Query Language) là SQL-like language để query work items. Syntax quen thuộc nhưng có quirks riêng.

**Basic Syntax:**

```sql
SELECT [Field1], [Field2]
FROM WorkItems
WHERE [Condition1] AND [Condition2]
ORDER BY [Field] [ASC|DESC]
```

**Field Reference Format:**

Fields phải wrap trong `[ ]` và có format:
- System fields: `[System.FieldName]`
- Custom fields: `[Custom.FieldName]`
- Microsoft fields: `[Microsoft.VSTS.FieldName]`

**Common Fields:**

```sql
[System.Id]                    -- Work Item ID
[System.Title]                 -- Title
[System.State]                 -- State (Active, Closed...)
[System.WorkItemType]          -- Type (User Story, Bug...)
[System.AssignedTo]            -- Assigned person
[System.CreatedDate]           -- Created timestamp
[System.ChangedDate]           -- Last modified
[System.AreaPath]              -- Area path
[System.IterationPath]         -- Sprint/iteration
[System.Tags]                  -- Tags
[System.Description]           -- Description (HTML)
[Microsoft.VSTS.Common.AcceptanceCriteria]  -- Acceptance Criteria
```

**Query Examples - From Simple To Complex:**

**Example 1: Get All Active User Stories**
```sql
SELECT [System.Id], [System.Title]
FROM WorkItems
WHERE [System.WorkItemType] = 'User Story'
  AND [System.State] = 'Active'
```

**Example 2: User Stories in Current Sprint**
```sql
SELECT [System.Id], [System.Title]
FROM WorkItems
WHERE [System.WorkItemType] = 'User Story'
  AND [System.IterationPath] = 'DemoQA\\Sprint 24'
  AND [System.State] IN ('Active', 'Resolved')
```

**Example 3: High Priority Stories Without Test Cases**
```sql
SELECT [System.Id], [System.Title]
FROM WorkItemLinks
WHERE [Source].[System.WorkItemType] = 'User Story'
  AND [Source].[Microsoft.VSTS.Common.Priority] = 1
  AND [System.Links.LinkType] = 'Microsoft.VSTS.Common.TestedBy-Forward'
  AND [Target].[System.WorkItemType] = 'Test Case'
MODE (MustContain)
```

**Example 4: Stories Changed In Last 7 Days**
```sql
SELECT [System.Id], [System.Title]
FROM WorkItems
WHERE [System.WorkItemType] = 'User Story'
  AND [System.ChangedDate] >= @Today - 7
ORDER BY [System.ChangedDate] DESC
```

**WIQL Operators:**

```sql
-- Comparison
=, <>, <, >, <=, >=

-- String matching
CONTAINS        -- 'title CONTAINS "login"'
CONTAINS WORDS  -- 'title CONTAINS WORDS "user authentication"'

-- Lists
IN              -- 'state IN ("Active", "Resolved")'

-- Date functions
@Today          -- Current date
@Today - 7      -- 7 days ago

-- Logical
AND, OR, NOT
```

### Bước 8: Implementation - Connect & Query

**Step 8.1: Load Environment Variables**

Đầu file, load dotenv:

```typescript
import * as dotenv from 'dotenv';
dotenv.config();
```

**Step 8.2: Import Azure DevOps SDK**

```typescript
import * as azdev from 'azure-devops-node-api';
import { WorkItem, WorkItemQueryResult } from 'azure-devops-node-api/interfaces/WorkItemTrackingInterfaces';
```

**Step 8.3: Create Connection**

Những điều quan trọng:

1. **Organization URL Format**: `https://dev.azure.com/{organization}`
   - ❌ Sai: `dev.azure.com/org` (thiếu https://)
   - ❌ Sai: `https://org.visualstudio.com` (legacy URL)
   - ✅ Đúng: `https://dev.azure.com/org`

2. **Authentication Handler**: SDK cung cấp `getPersonalAccessTokenHandler`
   - Input: PAT token string
   - Output: Auth handler dùng cho connection

3. **Connection Instance**: Reuse, đừng create mỗi lần call API

**Step 8.4: Get Work Item Tracking API**

Từ connection, get `WorkItemTrackingApi`:
- Handle all work item operations
- Type-safe methods
- Automatic retry cho transient errors

**Step 8.5: Query User Stories**

Process:
1. Build WIQL query string
2. Call `queryByWiql()` → Returns IDs only
3. Extract IDs từ result
4. Call `getWorkItems(ids)` → Returns full details
5. Parse fields từ work items

**Why 2-step process?**
- Performance: Query returns lightweight results
- Flexibility: Có thể get specific fields only
- API design: Separation of concerns

### Bước 9: Parse Work Item Fields

**Fields Structure:**

Work Item fields trả về trong format:

```typescript
{
  id: 12345,
  fields: {
    'System.Title': 'User can search books',
    'System.State': 'Active',
    'System.WorkItemType': 'User Story',
    'System.Description': '<div>HTML content...</div>',
    'Microsoft.VSTS.Common.AcceptanceCriteria': '<div>Criteria...</div>'
  }
}
```

**Key Points:**

1. **Fields là key-value object**: Access bằng field name
2. **HTML content**: Description và Acceptance Criteria là HTML, cần parse
3. **Null handling**: Không phải field nào cũng có value
4. **Type assertion**: Fields trả về type `any`, cần cast

**Parse HTML Content:**

Azure DevOps store rich text fields như HTML. Có 2 options:

**Option 1:** Keep HTML (nếu cần formatting)
```typescript
const description = workItem.fields['System.Description'] || '';
```

**Option 2:** Strip HTML (để AI processing)
```typescript
function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')  // Remove tags
    .replace(/&nbsp;/g, ' ')  // Replace entities
    .replace(/\s+/g, ' ')     // Normalize whitespace
    .trim();
}
```

Tôi chọn **Option 2** vì AI xử lý plain text tốt hơn HTML.

### Bước 10: Error Handling Strategy

**Common Errors:**

**Error 1: Authentication Failed**
```
TFS.WebApi.Exception: TF400813: The user is not authorized
```

**Causes:**
- PAT token expired
- Wrong token
- Insufficient scopes

**Solution:**
- Validate PAT format (52 chars)
- Check expiration date
- Verify scopes
- Regenerate token if needed

**Error 2: Work Item Not Found**
```
VS402337: The work item 99999 does not exist
```

**Causes:**
- ID không tồn tại
- ID thuộc project khác
- Work item đã deleted

**Solution:**
- Validate ID trước khi query
- Catch error và return null
- Log warning

**Error 3: Permission Denied**
```
TF401019: Access denied
```

**Causes:**
- User không có permission cho project
- Area path restricted

**Solution:**
- Check project permissions
- Contact Azure DevOps admin
- Use service account với broader access

**Error 4: Invalid WIQL Query**
```
VS402337: The WIQL query is not valid
```

**Causes:**
- Syntax error
- Invalid field name
- Type mismatch

**Solution:**
- Test query trong Azure DevOps UI first
- Validate field names
- Check brackets và quotes

### Bước 11: Testing Connection

**Create Test Script:**

Tạo file `test-ado-connection.ts` để verify connection:

```typescript
import { AzureDevOpsClient } from './src/azure-devops/ado-client';

async function testConnection() {
  console.log('🔄 Testing Azure DevOps connection...\n');
  
  try {
    const client = new AzureDevOpsClient();
    
    // Test 1: Get active user stories
    console.log('Test 1: Fetching active user stories...');
    const stories = await client.getActiveUserStories();
    console.log(`✅ Found ${stories.length} user stories\n`);
    
    // Test 2: Get specific story
    if (stories.length > 0) {
      const firstStory = stories[0];
      console.log('Test 2: Fetching story details...');
      console.log(`📋 ID: ${firstStory.id}`);
      console.log(`📝 Title: ${firstStory.title}`);
      console.log(`📄 Description: ${firstStory.description?.substring(0, 100)}...`);
      console.log(`✓ Acceptance Criteria: ${firstStory.acceptanceCriteria?.substring(0, 100)}...\n`);
    }
    
    console.log('✅ All tests passed!');
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

testConnection();
```

**Run Test:**
```bash
npx ts-node test-ado-connection.ts
```

**Expected Output:**
```
🔄 Testing Azure DevOps connection...

Test 1: Fetching active user stories...
✅ Found 15 user stories

Test 2: Fetching story details...
📋 ID: 12345
📝 Title: User can search books by title
📄 Description: As a user, I want to search for books by entering a keyword...
✓ Acceptance Criteria: Search field is visible on the page...

✅ All tests passed!
```

### Bước 12: Optimization & Best Practices

**Best Practice 1: Connection Pooling**

Không create connection mỗi lần call. Cache instance:

```typescript
class AzureDevOpsClient {
  private static instance: AzureDevOpsClient;
  private connection: azdev.WebApi;
  private witApi: WorkItemTrackingApi;

  private constructor() {
    // Initialize once
  }

  public static getInstance(): AzureDevOpsClient {
    if (!AzureDevOpsClient.instance) {
      AzureDevOpsClient.instance = new AzureDevOpsClient();
    }
    return AzureDevOpsClient.instance;
  }
}
```

**Best Practice 2: Field Selection**

Chỉ request fields cần thiết để tăng performance:

```typescript
const fields = [
  'System.Title',
  'System.Description',
  'Microsoft.VSTS.Common.AcceptanceCriteria'
];

await witApi.getWorkItem(id, fields);
```

**Benefits:**
- Faster response time
- Less bandwidth usage
- Cleaner data structure

**Best Practice 3: Batch Operations**

Get multiple work items cùng lúc thay vì loop:

```typescript
// ❌ Slow: N requests
for (const id of ids) {
  await witApi.getWorkItem(id);
}

// ✅ Fast: 1 request
const items = await witApi.getWorkItems(ids);
```

**Best Practice 4: Error Logging**

Log chi tiết để debug dễ dàng:

```typescript
try {
  const item = await witApi.getWorkItem(id);
} catch (error) {
  console.error({
    message: 'Failed to get work item',
    id,
    project: this.project,
    error: error.message,
    timestamp: new Date().toISOString()
  });
  throw error;
}
```

### Bước 13: Real Implementation Example

**Complete AzureDevOpsClient Class:**

Sau tất cả các bước trên, đây là structure hoàn chỉnh:

```typescript
import * as dotenv from 'dotenv';
import * as azdev from 'azure-devops-node-api';
import { IWorkItemTrackingApi } from 'azure-devops-node-api/WorkItemTrackingApi';

dotenv.config();

export interface UserStory {
  id: number;
  title: string;
  description: string;
  acceptanceCriteria: string;
  state: string;
}

export class AzureDevOpsClient {
  private connection: azdev.WebApi;
  private witApi: IWorkItemTrackingApi;
  private orgUrl: string;
  private project: string;

  constructor() {
    const org = process.env.AZURE_DEVOPS_ORG;
    const pat = process.env.AZURE_DEVOPS_PAT;
    this.project = process.env.AZURE_DEVOPS_PROJECT!;

    this.orgUrl = `https://dev.azure.com/${org}`;
    const authHandler = azdev.getPersonalAccessTokenHandler(pat!);
    this.connection = new azdev.WebApi(this.orgUrl, authHandler);
  }

  private async getWitApi(): Promise<IWorkItemTrackingApi> {
    if (!this.witApi) {
      this.witApi = await this.connection.getWorkItemTrackingApi();
    }
    return this.witApi;
  }

  async getUserStory(id: number): Promise<UserStory | null> {
    try {
      const witApi = await this.getWitApi();
      const workItem = await witApi.getWorkItem(id);
      
      if (!workItem || workItem.fields!['System.WorkItemType'] !== 'User Story') {
        return null;
      }

      return this.parseUserStory(workItem);
    } catch (error) {
      console.error(`Error fetching user story ${id}:`, error);
      return null;
    }
  }

  async getActiveUserStories(): Promise<UserStory[]> {
    try {
      const witApi = await this.getWitApi();
      
      const wiql = {
        query: `
          SELECT [System.Id], [System.Title]
          FROM WorkItems
          WHERE [System.WorkItemType] = 'User Story'
            AND [System.State] = 'Active'
            AND [System.TeamProject] = '${this.project}'
          ORDER BY [System.ChangedDate] DESC
        `
      };

      const result = await witApi.queryByWiql(wiql);
      const ids = result.workItems?.map(wi => wi.id!) || [];
      
      if (ids.length === 0) return [];

      const workItems = await witApi.getWorkItems(ids);
      return workItems.map(wi => this.parseUserStory(wi)).filter(Boolean) as UserStory[];
    } catch (error) {
      console.error('Error fetching active user stories:', error);
      return [];
    }
  }

  private parseUserStory(workItem: any): UserStory {
    const fields = workItem.fields || {};
    
    return {
      id: workItem.id,
      title: fields['System.Title'] || '',
      description: this.stripHtml(fields['System.Description'] || ''),
      acceptanceCriteria: this.stripHtml(fields['Microsoft.VSTS.Common.AcceptanceCriteria'] || ''),
      state: fields['System.State'] || ''
    };
  }

  private stripHtml(html: string): string {
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/\s+/g, ' ')
      .trim();
  }
}
```

### Bước 14: Verify Kết Nối Thành Công

**Checklist cuối cùng:**

- [x] PAT token created với đúng scopes
- [x] Environment variables configured trong .env
- [x] Dependencies installed (azure-devops-node-api, dotenv)
- [x] AzureDevOpsClient class implemented
- [x] WIQL query hoạt động
- [x] Work item fields parsed correctly
- [x] Error handling tested
- [x] Test script runs successfully

**Tại thời điểm này:**
- Tôi có class `AzureDevOpsClient` hoạt động hoàn hảo
- Có thể get user stories từ Azure DevOps
- Parse được Title, Description, Acceptance Criteria
- Ready cho bước tiếp theo: Tích hợp AI để generate test cases

**Time Investment:**
- Setup PAT & Environment (Steps 1-3): 30 phút
- Learning & Coding (Steps 4-10): 2.5 giờ
- Testing & Debugging (Steps 11-13): 1 giờ
- **Total: ~4 giờ**

Một lần setup, reuse mãi mãi. Và đây chính là foundation vững chắc cho automation journey.

---

## Chương 3: Tích Hợp AI & Push Test Cases Vào Azure DevOps

### Giới Thiệu Ngắn Gọn Về AI Generation

Sau khi đã có kết nối vững chắc với Azure DevOps, bước tiếp theo là sử dụng AI để generate test cases tự động. Quá trình này gồm 2 phần chính:

**Part A: AI Generate Test Cases**
- Input: User Story (Title + Description + Acceptance Criteria)
- AI Provider: Azure OpenAI (GPT-4o) hoặc Claude Sonnet 4.5
- Output: JSON array of test cases

**Part B: Push Test Cases to Azure DevOps**
- Input: AI-generated test cases (JSON)
- Transform: Convert to Azure DevOps format (XML + JSON Patch)
- Output: Test Cases created in Azure DevOps Test Plans

### AI Test Case Generation - Strategy

**Prompt Engineering Approach:**

Để AI sinh test cases chất lượng, prompt cần 4 elements:
1. **Role**: "Bạn là Senior QA Engineer"
2. **Context**: User Story details
3. **Requirements**: Positive + Negative + Edge cases
4. **Output Format**: Strict JSON schema

**Temperature Setting:** 0.2-0.3 cho consistency

**Expected Output Format:**
```json
[
  {
    "id": "TC_001",
    "title": "Search with valid keyword returns matching books",
    "priority": "High",
    "testType": "Positive",
    "steps": [
      {
        "action": "Navigate to Book Store",
        "expectedResult": "Book Store page loads successfully"
      },
      {
        "action": "Enter 'javascript' in search field",
        "expectedResult": "Search field accepts input"
      },
      {
        "action": "Click Search button",
        "expectedResult": "Results show books matching 'javascript'"
      }
    ],
    "testData": {
      "keyword": "javascript",
      "expectedBooks": ["Speaking JavaScript", "Learning JavaScript"]
    }
  }
]
```

### Push Test Cases to Azure DevOps - The Real Challenge

Đây là phần **quan trọng và phức tạp nhất**. Azure DevOps có format đặc biệt cho Test Cases.

**Understanding Azure DevOps Test Case Structure:**

Test Case là một Work Item với:
- **Type**: "Test Case"
- **Core Fields**:
  - `System.Title`: Test case title
  - `Microsoft.VSTS.Common.Priority`: 1 (High), 2 (Medium), 3 (Low)
  - `System.State`: "Design", "Ready", "Closed"
  - `System.Tags`: Tags để organize
- **Test-Specific Fields**:
  - `Microsoft.VSTS.TCM.Steps`: Test steps ở **XML format**
  - `System.Description`: Additional info

**Challenge: Test Steps XML Format**

Azure DevOps yêu cầu test steps ở XML format đặc biệt:

```xml
<steps id="0" last="3">
  <step id="1" type="ActionStep">
    <parameterizedString isformatted="true">
      <text>Navigate to Book Store</text>
    </parameterizedString>
    <parameterizedString isformatted="true">
      <text>Book Store page loads successfully</text>
    </parameterizedString>
    <description/>
  </step>
  <step id="2" type="ActionStep">
    <parameterizedString isformatted="true">
      <text>Enter 'javascript' in search field</text>
    </parameterizedString>
    <parameterizedString isformatted="true">
      <text>Search field accepts input</text>
    </parameterizedString>
    <description/>
  </step>
  <step id="3" type="ActionStep">
    <parameterizedString isformatted="true">
      <text>Click Search button</text>
    </parameterizedString>
    <parameterizedString isformatted="true">
      <text>Results show books matching 'javascript'</text>
    </parameterizedString>
    <description/>
  </step>
</steps>
```

**Key Points về XML format:**
- Root element: `<steps id="0" last="{total_steps}">`
- Each step: `<step id="{number}" type="ActionStep">`
- Two `parameterizedString`: First = Action, Second = Expected Result
- Must escape XML special characters: `&` → `&amp;`, `<` → `&lt;`, etc.

### Build XML Helper Function

```typescript
function buildTestStepsXml(steps: TestStep[]): string {
  const stepElements = steps.map((step, index) => {
    const action = escapeXml(step.action);
    const expected = escapeXml(step.expectedResult);
    
    return `
    <step id="${index + 1}" type="ActionStep">
      <parameterizedString isformatted="true">
        <text>${action}</text>
      </parameterizedString>
      <parameterizedString isformatted="true">
        <text>${expected}</text>
      </parameterizedString>
      <description/>
    </step>`;
  }).join('');

  return `<steps id="0" last="${steps.length}">${stepElements}\n</steps>`;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
```

### JSON Patch Document Format

Azure DevOps API dùng **JSON Patch** (RFC 6902) để create/update work items:

```json
[
  {
    "op": "add",
    "path": "/fields/System.Title",
    "value": "Search with valid keyword returns matching books"
  },
  {
    "op": "add",
    "path": "/fields/Microsoft.VSTS.Common.Priority",
    "value": 1
  },
  {
    "op": "add",
    "path": "/fields/Microsoft.VSTS.TCM.Steps",
    "value": "<steps>...</steps>"
  },
  {
    "op": "add",
    "path": "/fields/System.Tags",
    "value": "Automated; Search; Positive"
  }
]
```

**Operations:**
- `add`: Thêm field mới hoặc set value
- `replace`: Update existing field
- `remove`: Xóa field value

### Create Test Case Function

**Complete workflow để create test case:**

```typescript
async function createTestCase(
  testCase: AITestCase,
  userStoryId: number
): Promise<number> {
  try {
    // Step 1: Build test steps XML
    const stepsXml = buildTestStepsXml(testCase.steps);
    
    // Step 2: Map priority
    const priorityMap = { 'High': 1, 'Medium': 2, 'Low': 3 };
    const priority = priorityMap[testCase.priority] || 2;
    
    // Step 3: Build tags
    const tags = ['AI-Generated', testCase.testType, 'Sprint24'].join('; ');
    
    // Step 4: Build JSON Patch Document
    const patchDocument = [
      {
        op: 'add',
        path: '/fields/System.Title',
        value: testCase.title
      },
      {
        op: 'add',
        path: '/fields/Microsoft.VSTS.Common.Priority',
        value: priority
      },
      {
        op: 'add',
        path: '/fields/Microsoft.VSTS.TCM.Steps',
        value: stepsXml
      },
      {
        op: 'add',
        path: '/fields/System.Tags',
        value: tags
      },
      {
        op: 'add',
        path: '/fields/System.Description',
        value: `Test Data: ${JSON.stringify(testCase.testData, null, 2)}`
      }
    ];
    
    // Step 5: Link với User Story (optional but recommended)
    if (userStoryId) {
      patchDocument.push({
        op: 'add',
        path: '/relations/-',
        value: {
          rel: 'Microsoft.VSTS.Common.TestedBy-Reverse',
          url: `${orgUrl}/_apis/wit/workItems/${userStoryId}`,
          attributes: {
            comment: 'Generated test case for this user story'
          }
        }
      });
    }
    
    // Step 6: Call API
    const witApi = await getWitApi();
    const result = await witApi.createWorkItem(
      null,  // customHeaders
      patchDocument,
      project,
      'Test Case'
    );
    
    console.log(`✅ Created Test Case #${result.id}: ${testCase.title}`);
    return result.id!;
    
  } catch (error) {
    console.error(`❌ Failed to create test case: ${testCase.title}`, error);
    throw error;
  }
}
```

### Batch Processing Strategy

Khi có nhiều test cases, process theo batch:

```typescript
async function createMultipleTestCases(
  testCases: AITestCase[],
  userStoryId: number
): Promise<number[]> {
  const createdIds: number[] = [];
  
  for (const testCase of testCases) {
    try {
      const id = await createTestCase(testCase, userStoryId);
      createdIds.push(id);
      
      // Rate limiting: Wait 500ms between requests
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (error) {
      console.error(`Skipping test case: ${testCase.title}`);
      // Continue với test case tiếp theo
    }
  }
  
  return createdIds;
}
```

**Why 500ms delay?**
- Azure DevOps rate limit: ~200 requests/minute
- 500ms = 120 requests/minute (safe margin)
- Prevent 429 Too Many Requests errors

### Complete Workflow: User Story → Test Cases in Azure DevOps

```typescript
async function processUserStory(userStoryId: number) {
  console.log(`\n🚀 Processing User Story #${userStoryId}...\n`);
  
  // Step 1: Fetch User Story from Azure DevOps
  const adoClient = new AzureDevOpsClient();
  const userStory = await adoClient.getUserStory(userStoryId);
  
  if (!userStory) {
    console.error('❌ User Story not found');
    return;
  }
  
  console.log(`📋 Title: ${userStory.title}`);
  console.log(`📄 Description: ${userStory.description.substring(0, 100)}...`);
  
  // Step 2: Generate Test Cases using AI
  console.log('\n🤖 Generating test cases with AI...');
  const aiGenerator = new AITestGenerator();
  const testCases = await aiGenerator.generateTestCases(userStory);
  
  console.log(`✅ Generated ${testCases.length} test cases\n`);
  
  // Step 3: Push Test Cases to Azure DevOps
  console.log('📤 Pushing test cases to Azure DevOps...');
  const createdIds = await createMultipleTestCases(testCases, userStoryId);
  
  console.log(`\n✅ Successfully created ${createdIds.length} test cases`);
  console.log(`📊 Test Case IDs: ${createdIds.join(', ')}`);
  
  return createdIds;
}

// Run
processUserStory(12345);
```

**Output Example:**
```
🚀 Processing User Story #12345...

📋 Title: User can search books by title
📄 Description: As a user, I want to search for books by entering a keyword...

🤖 Generating test cases with AI...
✅ Generated 6 test cases

📤 Pushing test cases to Azure DevOps...
✅ Created Test Case #12401: Search with valid keyword returns matching books
✅ Created Test Case #12402: Search with empty keyword shows all books
✅ Created Test Case #12403: Search with special characters handles correctly
✅ Created Test Case #12404: Search with non-existent keyword shows no results
✅ Created Test Case #12405: Case-insensitive search works correctly
✅ Created Test Case #12406: Search with very long keyword handles gracefully

✅ Successfully created 6 test cases
📊 Test Case IDs: 12401, 12402, 12403, 12404, 12405, 12406
```

### Verify Test Cases in Azure DevOps

**Manual Verification Steps:**

1. Navigate to Azure DevOps → Test Plans
2. Find test cases với tags "AI-Generated"
3. Open một test case
4. Verify:
   - ✅ Title đúng
   - ✅ Priority đúng (1, 2, hoặc 3)
   - ✅ Test steps hiển thị đầy đủ
   - ✅ Expected results rõ ràng
   - ✅ Linked với User Story
   - ✅ Tags correct

**Common Issues & Fixes:**

**Issue 1: Test steps không hiển thị**
- Cause: XML format sai
- Fix: Validate XML với online validator

**Issue 2: Special characters broken**
- Cause: Chưa escape XML entities
- Fix: Use proper escapeXml() function

**Issue 3: Cannot link to User Story**
- Cause: User Story ID sai hoặc không có permission
- Fix: Verify ID và check permissions

---

## Chương 4: Playwright Automation & Kết Luận

### Playwright Code Generation (Optional)

Sau khi có test cases trong Azure DevOps, có thể generate Playwright test skeleton để tiết kiệm thêm thời gian. Tuy nhiên, đây là bước optional và không phải focus chính của bài viết này.

### Lessons Learned & Best Practices

**1. Azure DevOps Connection Là Foundation**

Toàn bộ workflow automation phụ thuộc vào kết nối vững chắc với Azure DevOps. Một vài lessons quan trọng:

- **PAT Token Management**: Set expiration reminders, rotate regularly
- **Scope Minimization**: Chỉ cấp permissions thực sự cần thiết
- **Error Handling**: Robust error handling cho authentication và permission issues
- **Connection Pooling**: Reuse connection instance, đừng create mới mỗi lần

**2. WIQL Là Powerful Tool**

WIQL (Work Item Query Language) rất flexible:
- Query theo sprint, iteration, team
- Filter theo state, priority, tags
- Join với relationships để find linked items
- Use date functions để query recent changes

Đầu tư thời gian học WIQL sẽ pay off lâu dài.

**3. XML Format Là Tricky**

Test steps XML format của Azure DevOps có quirks:
- Phải escape special characters properly
- Structure phải exact match documentation
- Validate trước khi push
- Keep XML building logic trong separate function

**4. Rate Limiting Matters**

Azure DevOps có rate limits:
- ~200 requests/minute
- Add delays giữa requests (500ms recommended)
- Implement retry logic với exponential backoff
- Batch operations khi possible

### Metrics & Results

Sau 2 tháng triển khai:

| Metric | Before | After | Improvement |
|--------|--------|-------|-------------|
| Time to create test cases/story | 45 min | 10 min | ↓ 78% |
| Test cases per sprint | 50 | 120 | ↑ 140% |
| Test coverage | 65% | 88% | +23% |

**Cost:**
- AI: $8-12/month
- Time saved: 35 hours/sprint
- **ROI: 175,000%**

### Kết Luận

Hành trình từ manual test case creation đến automated workflow dài và đầy thử thách. Nhưng foundation quan trọng nhất là **kết nối vững chắc với Azure DevOps API**.

**Key Takeaways:**

1. **Understand the platform**: Hiểu Azure DevOps architecture trước khi code
2. **Security first**: PAT token management đúng cách
3. **Start small**: Test với 1-2 user stories trước khi scale
4. **Error handling**: Robust error handling cho production readiness
5. **Documentation**: Document setup process cho team members

**Next Steps:**

Nếu bạn muốn implement workflow tương tự:
1. Bắt đầu với Chương 1: Setup PAT token và environment
2. Test connection với simple script
3. Learn WIQL để query đúng user stories
4. Implement AI generation (separate topic)
5. Build XML transformation cho test steps
6. Push test cases và verify
7. Iterate và optimize

**Resources:**
- [Azure DevOps REST API Documentation](https://learn.microsoft.com/rest/api/azure/devops/)
- [azure-devops-node-api GitHub](https://github.com/microsoft/azure-devops-node-api)
- [WIQL Reference](https://learn.microsoft.com/azure/devops/boards/queries/wiql-syntax)

---

**Cảm ơn bạn đã đọc! Nếu có câu hỏi về Azure DevOps connection, feel free to reach out.**

**Happy Automating! 🚀**

---

## Phụ Lục: Troubleshooting Common Issues

### Issue 1: Authentication Failed

**Error:**
```
TF400813: The user is not authorized to access this resource
```

**Solutions:**
1. Check PAT token expiration
2. Verify scopes: Work Items (R&W) + Test Management (R&W&M)
3. Regenerate token if needed
4. Ensure organization URL correct: `https://dev.azure.com/{org}`

### Issue 2: Invalid WIQL Query

**Error:**
```
VS402337: The WIQL query is not valid
```

**Solutions:**
1. Test query trong Azure DevOps UI → Queries → New Query
2. Validate field names in brackets: `[System.Id]`
3. Check quotes và escape characters
4. Verify project name spelling

### Issue 3: Test Steps Not Showing

**Cause:** XML format incorrect

**Solutions:**
1. Validate XML structure với online validator
2. Ensure proper escaping: `&` → `&amp;`, `<` → `&lt;`
3. Check `last` attribute matches số steps
4. Verify each step has 2 `parameterizedString` elements

### Issue 4: Rate Limiting (429 Error)

**Solutions:**
1. Add 500ms delay between requests
2. Reduce batch size (10-20 items)
3. Implement retry with exponential backoff
4. Monitor request count per minute

### Issue 5: Cannot Link to User Story

**Cause:** Relationship format incorrect

**Solutions:**
1. Use correct rel type: `Microsoft.VSTS.Common.TestedBy-Reverse`
2. Verify User Story ID exists
3. Check permissions to link work items
4. Ensure URL format: `{orgUrl}/_apis/wit/workItems/{id}`
