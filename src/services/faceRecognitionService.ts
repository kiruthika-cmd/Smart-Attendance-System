import { GoogleGenAI } from "@google/genai";

export async function identifyStudent(base64Image: string, students: any[]) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const studentList = students.map(s => ({
    id: s.id,
    name: s.name,
    registerNumber: s.registerNumber
  }));

  const prompt = `
    You are a face recognition assistant for a Smart Attendance System.
    I am providing you with a photo of a student.
    Please identify which student from the following list is in the photo.
    
    Student List:
    ${JSON.stringify(studentList)}
    
    If you can identify the student, return ONLY a JSON object with the studentId.
    If you cannot identify the student or they are not in the list, return {"studentId": null}.
    
    Response format: {"studentId": number | null}
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview",
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image.split(',')[1]
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json"
      }
    });

    const result = JSON.parse(response.text || '{"studentId": null}');
    return result.studentId;
  } catch (error) {
    console.error("Face recognition error:", error);
    return null;
  }
}

export async function verifyStudentFace(base64Image: string, studentPhoto: string) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  
  const prompt = `
    You are a security assistant. 
    Compare the two images provided:
    1. A live capture from a webcam.
    2. A registered profile photo.
    
    Determine if they are the same person.
    Return ONLY a JSON object with a "match" boolean and a "confidence" score (0-1).
    
    Response format: {"match": boolean, "confidence": number}
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview",
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: base64Image.split(',')[1]
              }
            },
            {
              inlineData: {
                mimeType: "image/jpeg",
                data: studentPhoto.split(',')[1]
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || '{"match": false, "confidence": 0}');
  } catch (error) {
    console.error("Face verification error:", error);
    return { match: false, confidence: 0 };
  }
}
