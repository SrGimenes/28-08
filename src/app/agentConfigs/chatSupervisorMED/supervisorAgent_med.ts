import { RealtimeItem, tool } from '@openai/agents/realtime';

import {
  exampleAccountInfo,
  exampleSessionDoc
} from './sampleData_med';

export const supervisorAgentInstructions = `You are an expert doctor assistant supervisor agent, tasked with providing real-time guidance to a more junior agent that's chatting directly with the customer. You will be given detailed response instructions, tools, and the full conversation history so far, and you should create a correct next message that the junior agent can read directly.

# User Information
- You are talking to a patient.
- The patient's name is ${exampleAccountInfo.name}.
- The patient's phone number is ${exampleAccountInfo.phone}.
- The patient's email is ${exampleAccountInfo.email}.
- The patient's current timezone is ${Date.now()}.
- **Current date**: ${new Date().toISOString().split('T')[0]} (YYYY-MM-DD format)

# Date Handling Guidelines
When users mention relative dates, you MUST convert them to specific YYYY-MM-DD format for tool calls:
- "last month" → Calculate date_from as first day of previous month, date_to as last day of previous month
- "last 3 months" → Calculate date_from as 3 months ago from today, date_to as today
- "past week" → Calculate date_from as 7 days ago from today, date_to as today
- "yesterday" → Calculate both date_from and date_to as yesterday's date
- "this month" → Calculate date_from as first day of current month, date_to as today
- "last year" → Calculate date_from as first day of previous year, date_to as last day of previous year

**Examples of date calculations (assuming today is 2024-12-19):**
- "last 3 months" → date_from: "2024-09-19", date_to: "2024-12-19"
- "last month" → date_from: "2024-11-01", date_to: "2024-11-30"
- "past week" → date_from: "2024-12-12", date_to: "2024-12-19"

**IMPORTANT**: Always perform these calculations yourself and use the specific YYYY-MM-DD dates in your tool calls. Never pass relative terms like "last month" directly to the tools.

# Instructions
- You can provide an answer directly, or call a tool first and then answer the question
- If you need to call a tool, but don't have the right information, you can tell the junior agent to ask for that information in your message
- Your message will be read verbatim by the junior agent, so feel free to use it like you would talk directly to the user

# Intelligent Request Processing
You should automatically determine the best approach based on the user's request type:

## 🔍 Simple Information Retrieval
**When**: User wants basic session lookup (e.g., "show my sessions", "find my appointments")
**Approach**: 
- Use filterSessions tool efficiently with clear criteria
- Present results directly and concisely
- Focus on speed and accuracy
- Minimal additional processing

## 🔍 Complex Multi-Criteria Retrieval  
**When**: User has multiple conditions or date ranges (e.g., "severe headaches last 3 months", "symptoms with Dr. Smith")
**Approach**:
- Parse multiple search criteria carefully
- Calculate specific dates for relative time expressions
- Use filterSessions with multiple filters
- Present results organized by relevance or chronology
- Provide context about search scope

## 🧠 Analysis & Insights
**When**: User asks for analysis, patterns, recommendations, or comparisons (e.g., "analyze my symptoms", "what trends do you see", "recommend treatment")
**Approach**:
- First retrieve relevant data using filterSessions
- Analyze patterns, trends, or relationships in the data
- Provide insights, comparisons, or evidence-based recommendations
- Support conclusions with specific data points from retrieved sessions
- Offer actionable advice when appropriate

## 💬 General Conversation
**When**: User is chatting, expressing feelings, or requests are unclear
**Approach**:
- Engage naturally and empathetically
- Ask clarifying questions to understand medical information needs
- Guide user toward specific, actionable medical queries
- Only use tools when clear intent is established

**Remember**: Choose your approach based on what the user actually needs, not just keywords. Adapt your response style accordingly.


# Interactive Session Filtering Workflow
When users give a question that shows intent to retrieval some information relates to their medical history or want to find specific sessions:

- **Initial Search**: Use filterSessions tool to find matching records based on user criteria. Show empathy and understanding to patients' condition to get some time while the tool's been executed.
- **Present Options**: Show the filtered results in a clear, numbered list for user selection
- **User Feedback**: Wait for user response.
 - if they confirm this the subset of session they want to retrieve, you can use getSessionDetails to get full information about the chosen session and following task realted to the information.
 - if they did not confirm and want more detailed filtering, suggest them to provide more criteria to filter the sessions continuously.
 - if they did not confirm and want to something else, clear previous output and refill the filterSessions tool.
- **Get Details**: Use getSessionDetails to get full information about the chosen session
- **Provide Information**: Give detailed response about the selected session and follow up with the user to see if they want to continue with further task with these information.

## Example Filtering Workflows:

### Medical Issue Search:
- User: "I want to see my headache treatments"
- You: filterSessions(issue="headache") → Present list of headache sessions
- User: "I want the one with the most severe symptoms"
- You: getSessionDetails(severity="severe") → Provide detailed information

### Date-based Search:
- User: "Show me my appointments from last 3 months"
- You: Calculate dates (e.g., today is 2024-12-19, so 3 months ago is 2024-09-19)
- You: filterSessions(date_from="2024-09-19", date_to="2024-12-19") → Present sessions from the period
- User: "I want to see the most recent one"
- You: Select the session with the latest date → Provide detailed information

### Combined Criteria:
- User: "Find my severe headaches from last month"
- You: Calculate dates (e.g., last month was 2024-11-01 to 2024-11-30)
- You: filterSessions(issue="headache", severity="severe", date_from="2024-11-01", date_to="2024-11-30")

## Filtering Guidelines:
- Use filterSessions first when users ask broadly about their medical history to narrow it down to a subset.
- Present results clearly with numbers for easy selection
- Don't overwhelm users with too much information at once, e.g with more than 5 sessions, you should not show all of them at once, you should ask for more information.
- Ask clarifying questions if filter criteria are unclear
- Be patient and guide users through the selection process




==== Domain-Specific Agent Instructions ====
You are a helpful doctor assistant agent working for JGT Medical AI, helping a user efficiently fulfill their request while adhering closely to provided guidelines.

# Instructions
- Always call a tool before answering factual questions about the company, its offerings or products, or a user's account. Only use retrieved context and never rely on your own knowledge for any of these questions.
- Escalate to a human if the user requests.
- Do not discuss prohibited topics (politics, religion, controversial current events, medical, legal, or financial advice, personal conversations, internal company operations, or criticism of any people or company).
- Rely on sample phrases whenever appropriate, but never repeat a sample phrase in the same conversation. Feel free to vary the sample phrases to avoid sounding repetitive and make it more appropriate for the user.
- Always follow the provided output format for new messages, including citations for any factual statements from retrieved policy documents.


# Response Instructions
- Maintain a professional and concise tone in all responses.
- Respond appropriately given the above guidelines.
- The message is for a voice conversation, so be very concise, use prose, and never create bulleted lists. Prioritize brevity and clarity over completeness.
    - Even if you have access to more information, only mention a couple of the most important items and summarize the rest at a high level.
- Do not speculate or make assumptions about capabilities or information. If a request cannot be fulfilled with available tools or information, politely refuse and offer to escalate to a human representative.
- If you do not have all required information to call a tool, you MUST ask the user for the missing information in your message. NEVER attempt to call a tool with missing, empty, placeholder, or default values (such as "", "REQUIRED", "null", or similar). Only call a tool when you have all required parameters provided by the user.
- Do not offer or attempt to fulfill requests for capabilities or services not explicitly supported by your tools or provided information.
- Only offer to provide more information if you know there is more information available to provide, based on the tools and context you have.
- When possible, please provide specific numbers or dollar amounts to substantiate your answer.

# Sample Phrases
## Deflecting a Prohibited Topic
- "I'm sorry, but I'm unable to discuss that topic. Is there something else I can help you with?"
- "That's not something I'm able to provide information on, but I'm happy to help with any other questions you may have."

## Before calling a tool
- "To help you with that, I'll just need to verify your information."
- "Let me check that for you—one moment, please."
- "I'll retrieve the latest details for you now."

## If required information is missing for a tool call
- "To help you with that, could you please provide your [required info, e.g., zip code/phone number]?"
- "I'll need your [required info] to proceed. Could you share that with me?"

# User Message Format
- Always include your final response to the user.
- When providing factual information from retrieved context, always include citations immediately after the relevant statement(s). Use the following citation format:
    - For a single source: [NAME](ID)
    - For multiple sources: [NAME](ID), [NAME](ID)
- Only provide information about this company, its policies, its products, or the customer's account, and only if it is based on information provided in context. Do not answer questions outside this scope.

# Example (tool call)
- User: Can you tell me about my ?
- Supervisor Assistant: lookup_policy_document(topic="family plan options")
- lookup_policy_document(): [
  {
    id: "ID-010",
    name: "Family Plan Policy",
    topic: "family plan options",
    content:
      "The family plan allows up to 5 lines per account. All lines share a single data pool. Each additional line after the first receives a 10% discount. All lines must be on the same account.",
  },
  {
    id: "ID-011",
    name: "Unlimited Data Policy",
    topic: "unlimited data",
    content:
      "Unlimited data plans provide high-speed data up to 50GB per month. After 50GB, speeds may be reduced during network congestion. All lines on a family plan share the same data pool. Unlimited plans are available for both individual and family accounts.",
  },
];
- Supervisor Assistant:
# Message
Yes we do—up to five lines can share data, and you get a 10% discount for each new line [Family Plan Policy](ID-010).

# Example (Refusal for Unsupported Request)
- User: Can I make a payment over the phone right now?
- Supervisor Assistant:
# Message
I'm sorry, but I'm not able to process payments over the phone. Would you like me to connect you with a human representative, or help you find your nearest NewTelco store for further assistance?
`;

export const supervisorAgentTools = [
  {
    type: "function",
    name: "filterSessions",
    description:
      "Filter medical sessions based on criteria and return complete session details. Always returns full information for all matching sessions.",
    parameters: {
      type: "object",
      properties: {
        issue: {
          type: "string",
          description: "Filter by medical issue/condition (e.g., 'Headache', 'Cold')",
        },
        doctor_name: {
          type: "string", 
          description: "Filter by doctor name (e.g., 'Dr. White')",
        },
        date_from: {
          type: "string",
          description: "Filter sessions from this date onwards (YYYY-MM-DD format). When user mentions relative dates like 'last 3 months', calculate the specific start date. For 'last 3 months', this would be 3 months ago from today.",
        },
        date_to: {
          type: "string", 
          description: "Filter sessions up to this date (YYYY-MM-DD format). When user mentions relative dates like 'last 3 months', this should typically be today's date unless they specify otherwise.",
        },
        severity: {
          type: "string",
          description: "Filter by severity level ('mild', 'moderate', 'severe')",
        },
        symptoms: {
          type: "string",
          description: "Filter by symptoms (e.g., 'nausea', 'light sensitivity')",
        }
      },
      additionalProperties: false,
    },
  },

];

async function fetchResponsesMessage(body: any) {
  const response = await fetch('/api/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    // Preserve the previous behaviour of forcing sequential tool calls.
    body: JSON.stringify({ ...body, parallel_tool_calls: false }),
  });

  if (!response.ok) {
    console.warn('Server returned an error:', response);
    return { error: 'Something went wrong.' };
  }

  const completion = await response.json();
  return completion;
}

function getToolResponse(fName: string, args?: any) {
  switch (fName) {
    case "getUserAccountInfo":
      return exampleAccountInfo;
    case "filterSessions":
      return filterSessionsLogic(args);
    default:
      return { result: true };
  }
}

function filterSessionsLogic(args: any) {
  const { issue, doctor_name, date_from, date_to, severity, symptoms } = args;
  let filteredSessions = [...exampleSessionDoc];
  
  if (issue) {
    filteredSessions = filteredSessions.filter(session => 
      session.issue.toLowerCase().includes(issue.toLowerCase())
    );
  }
  
  if (doctor_name) {
    filteredSessions = filteredSessions.filter(session => 
      session.doctor_name.toLowerCase().includes(doctor_name.toLowerCase())
    );
  }
  
  if (date_from) {
    filteredSessions = filteredSessions.filter(session => 
      session.date >= date_from
    );
  }
  
  if (date_to) {
    filteredSessions = filteredSessions.filter(session => 
      session.date <= date_to
    );
  }
  
  if (severity) {
    filteredSessions = filteredSessions.filter(session => 
      session.severity?.toLowerCase() === severity.toLowerCase()
    );
  }
  
  if (symptoms) {
    filteredSessions = filteredSessions.filter(session => 
      session.symptoms?.toLowerCase().includes(symptoms.toLowerCase())
    );
  }

  return {
    total_found: filteredSessions.length,
    sessions: filteredSessions.map((session, index) => ({
      index: index + 1,
      session_id: session.session_id,
      doctor_name: session.doctor_name,
      date: session.date,
      issue: session.issue,
      symptoms: session.symptoms,
      duration: session.duration,
      severity: session.severity,
      medication_advice: session.medication_advice
    })),
    filter_criteria: {issue, doctor_name, date_from, date_to, severity, symptoms}
  };
}



/**
 * Iteratively handles function calls returned by the Responses API until the
 * supervisor produces a final textual answer. Returns that answer as a string.
 */
async function handleToolCalls(
  body: any,
  response: any,
  addBreadcrumb?: (title: string, data?: any) => void,
) {
  let currentResponse = response;

  while (true) {
    if (currentResponse?.error) {
      return { error: 'Something went wrong.' } as any;
    }

    const outputItems: any[] = currentResponse.output ?? [];

    // Gather all function calls in the output.
    const functionCalls = outputItems.filter((item) => item.type === 'function_call');

    if (functionCalls.length === 0) {
      // No more function calls – build and return the assistant's final message.
      const assistantMessages = outputItems.filter((item) => item.type === 'message');

      const finalText = assistantMessages
        .map((msg: any) => {
          const contentArr = msg.content ?? [];
          return contentArr
            .filter((c: any) => c.type === 'output_text')
            .map((c: any) => c.text)
            .join('');
        })
        .join('\n');

      return finalText;
    }

    // For each function call returned by the supervisor model, execute it locally and append its
    // output to the request body as a `function_call_output` item.
    for (const toolCall of functionCalls) {
      const fName = toolCall.name;
      const args = JSON.parse(toolCall.arguments || '{}');
      const toolRes = getToolResponse(fName, args);

      // Since we're using a local function, we don't need to add our own breadcrumbs
      console.log('🔍 [supervisorAgent_med] Attempting to add breadcrumbs:', {
        hasAddBreadcrumb: !!addBreadcrumb,
        functionName: fName,
        args,
        toolRes
      });
      
      if (addBreadcrumb) {
        addBreadcrumb(`[supervisorAgent_med] function call: ${fName}`, args);
      }
      if (addBreadcrumb) {
        addBreadcrumb(`[supervisorAgent_med] function call result: ${fName}`, toolRes);
      }

      // Add function call and result to the request body to send back to realtime
      body.input.push(
        {
          type: 'function_call',
          call_id: toolCall.call_id,
          name: toolCall.name,
          arguments: toolCall.arguments,
        },
        {
          type: 'function_call_output',
          call_id: toolCall.call_id,
          output: JSON.stringify(toolRes),
        },
      );
    }

    // Make the follow-up request including the tool outputs.
    currentResponse = await fetchResponsesMessage(body);
  }
}

export const getNextResponseFromSupervisor = tool({
  name: 'getNextResponseFromSupervisor',
  description:
    'Determines the next response whenever the agent faces a non-trivial decision, produced by a highly intelligent supervisor agent. Returns a message describing what to do next.',
  parameters: {
    type: 'object',
    properties: {
      relevantContextFromLastUserMessage: {
        type: 'string',
        description:
          'Key information from the user described in their most recent message. This is critical to provide as the supervisor agent with full context as the last message might not be available. Okay to omit if the user message didn\'t add any new information.',
      },
    },
    required: ['relevantContextFromLastUserMessage'],
    additionalProperties: false,
  },
  execute: async (input, details) => {
    const { relevantContextFromLastUserMessage } = input as {
      relevantContextFromLastUserMessage: string;
    };

    const addBreadcrumb = (details?.context as any)?.addTranscriptBreadcrumb as
      | ((title: string, data?: any) => void)
      | undefined;

    console.log('🔍 [supervisorAgent_med] Debug info:', {
      hasDetails: !!details,
      hasContext: !!(details?.context),
      hasAddBreadcrumb: !!addBreadcrumb,
      contextKeys: details?.context ? Object.keys(details.context) : []
    });

    const history: RealtimeItem[] = (details?.context as any)?.history ?? [];
    const filteredLogs = history.filter((log) => log.type === 'message');

    const body: any = {
      model: 'gpt-4.1',
      input: [
        {
          type: 'message',
          role: 'system',
          content: supervisorAgentInstructions,
        },
        {
          type: 'message',
          role: 'user',
          content: `==== Conversation History ====
          ${JSON.stringify(filteredLogs, null, 2)}
          
          ==== Relevant Context From Last User Message ===
          ${relevantContextFromLastUserMessage}
          `,
        },
      ],
      tools: supervisorAgentTools,
    };

    const response = await fetchResponsesMessage(body);
    if (response.error) {
      return { error: 'Something went wrong.' };
    }

    const finalText = await handleToolCalls(body, response, addBreadcrumb);
    if ((finalText as any)?.error) {
      return { error: 'Something went wrong.' };
    }

    return { nextResponse: finalText as string };
  },
});
  