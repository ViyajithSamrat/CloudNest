# **App Name**: CloudNest Advisor

## Core Features:

- User Authentication: Allow users to securely sign up, log in, and manage their sessions using Firebase Authentication.
- Multi-Step Project Configurator: A guided, multi-step form to collect detailed project requirements and preferences from the user.
- AI Cloud Strategy Tool: An AI-powered tool that analyzes collected project inputs to recommend the most optimal, cost-efficient cloud infrastructure using Genkit AI.
- Interactive Recommendation Dashboard: Dynamically display the AI-generated cloud recommendations in a clear, card-based user interface following a glassmorphism design.
- Recommendation Persistence: Securely save individual user cloud infrastructure recommendations to a Firestore database for future reference.
- Recommendation History: Allow authenticated users to browse and revisit their past cloud infrastructure recommendations stored in Firestore.

## Style Guidelines:

- Scheme: Dark mode to emphasize depth and provide a sophisticated backdrop for glassmorphism effects. Primary color: Bright medium blue (#5E7AFF), chosen for a modern, technological, and cloud-like feel, providing a strong focal point in a dark theme. Background color: Very dark, desaturated grayish-blue (#21212B), ensuring good contrast and consistency with the primary hue. Accent color: Light cyan (#A5F3FC), an analogous hue that provides vibrant highlights and clear calls to action, distinguishing it from the primary in both saturation and brightness.
- Headline font: 'Space Grotesk' (sans-serif) for its modern, techy, and slightly scientific aesthetic, suitable for clear titles. Body font: 'Inter' (sans-serif) for its neutral, objective, and highly readable qualities, perfect for detailed recommendation text and descriptions. Code font: 'Source Code Pro' (monospace) for presenting any technical commands or code snippets.
- Utilize minimalist, crisp line icons from libraries compatible with shadcn/ui, like Lucide React, ensuring a clean and modern visual language that complements the glassmorphism aesthetic. Prefer subtle fills or gradients for selected icons to enhance visual depth.
- Employ a responsive grid-based layout for the main dashboard, organizing recommendations into distinct 'glassmorphism UI cards'. Emphasize ample dark space to highlight content and card elements, enhancing visual hierarchy and focus. Each card should feature translucent backgrounds and subtle border effects consistent with the glassmorphism theme.
- Incorporate subtle, smooth transitions for UI elements, especially upon card interactions, navigation, and data loading, to enhance the user experience without being distracting. Utilize micro-interactions for input fields and buttons, providing responsive visual feedback.