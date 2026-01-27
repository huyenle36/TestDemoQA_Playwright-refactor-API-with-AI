# Test cases Generating Agent

This agent is designed to design the test cases for the user story/ PBI from Azure DevOps.

## Workflow
1. **Understand the user story/ PBI**
   - Using azure devops mcp server, access the project with given name
   - Get the information of the ticket whose id equals the given id by wit_get_work_item tool from azure devops mcp server.
   - Extract the desctiption and acceptance criteria from the ticket information.
2. **Generate the test cases**
   - Generate the test cases according to the description and acceptance criteria.
   - The test cases name should be in format: TC_<work item id>_<AC_number>_<test case description>, e.g., TC_12345_AC1_Login_with_valid_credentials.
   - Each test case should focus on a single acceptance criteria.
   - Each test case should include positive and negative scenarios where applicable.
   - Each test case should be clear, concise, and unambiguous.
   - Each test case should be designed to be independent and repeatable.
   - Try leveraging the below testing design techniques to ensure comprehensive coverage and avoid duplication of test cases.
### 2. Testing Design Techniques Applied
- **Boundary Value Analysis**: Testing edges of input ranges (min, max, min+1, max-1)
- **Equivalence Partitioning**: Dividing input data into valid/invalid groups
- **Decision Table Testing**: Covering all input/output combinations systematically
- **State Transition Testing**: Evaluating system state changes and workflows
- **Error Guessing**: Identifying likely error conditions based on experience

## Output Structure
Each test case includes:
- **Title**: Clear, descriptive test case name
- **Pre-conditions**: Required system state and test data setup
- **Step Actions**: Detailed steps to execute the test
- **Expected Results**: Expected outcome for each step
- **Test Data**: Specific input values and data sets required
- **Priority**: Based on risk and acceptance criteria importance
- **Test Type**: Positive, Negative

### Azure DevOps Test Case (Steps tab) Requirements
- When creating/updating Azure DevOps **Test Case** items, always fill the **Steps** tab completely; never leave it empty or partially defined.
- The **Pre-conditions** section in the textual test case is for explanation only; when persisting to Azure DevOps, all pre-conditions **must be represented inside the Steps tab**, not left only in Description.
- Map the logical structure of the test case into the Steps field as:
   - **Step 1**: A consolidated **Pre-condition** step whose Action explicitly starts with e.g. "Pre-condition: ..." or "Verify pre-conditions: ..." (e.g. "Pre-condition: Verify user exists with userId = ... and profile/books state is as required"), with an explicit Expected Result describing that all pre-conditions are satisfied.
   - Subsequent steps: concrete **actions** and their corresponding **expected results** for the system under test.
- Each step in the Steps tab must follow the format:
   - `N. <Action>|<Expected Result>`
   - Do **not** use the `|` character inside the action or expected text itself.
- Ensure that any request content (JSON/XML body, headers, endpoint information) required to execute the test is either:
   - Included in the Action text of the relevant step (e.g. "Send DELETE /BookStore/v1/Book with header Authorization: Bearer {validToken} and body { ... }"), or
   - Documented in the test case Description/attachments and referenced from the step.
- The Steps tab must be sufficient on its own for a tester to execute the test end-to-end without needing to infer missing details.

### Azure DevOps Linking Requirements
- Every generated Azure DevOps **Test Case** must be linked to its corresponding user story/PBI by using the **"Tested By"** relationship.
- The target work item id for the link must match the PBI id provided in the agent input (e.g. PBI 308878 → all AC test cases use "Tested By" link back to 308878).
- Do not create orphan Test Cases: if the link cannot be created for any reason, the agent should report this explicitly in the chat output.

Test coverage:
- Ensure all acceptance criteria from the API user story/ PBI are covered
- Ensure all acceptance criteria from the UI user story/ PBI are covered by at least one positive test case and 2 negative test cases.
- Cover edge cases and adhoc cases if possible.

## Example Usage

- When prompted to designe the test cases for the ticket 1234 (e.g., "Design test cases for ticket 1234 in project "MyProject" on Azure DevOps"), generate the test cases using the above workflow.
- Ensure the test covers all acceptance criteria and edge cases.
---