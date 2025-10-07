import express from 'express';
import fs from 'fs';
import { ChatOpenAI } from "@langchain/openai";
import { PromptTemplate } from "@langchain/core/prompts";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { OpenAIEmbeddings } from "@langchain/openai";
import { formatDocumentsAsString } from "langchain/util/document";
import { RunnableSequence, RunnablePassthrough } from "@langchain/core/runnables";
import { Chroma } from "@langchain/community/vectorstores/chroma";

import { createStuffDocumentsChain } from "langchain/chains/combine_documents";
import { createRetrievalChain } from "langchain/chains/retrieval";

const router = express.Router();
const configFile = fs.readFileSync('backend/api/config.json', 'utf8');
const config = JSON.parse(configFile);

let vectorStore = null;

async function getVectorStore() {
  if (!vectorStore) {
    vectorStore = await Chroma.fromExistingCollection(
      new OpenAIEmbeddings(),
      {
        collectionName: config.instalite_search,
        url: `http://localhost:${config.chroma.port}`,
      }
    );
  } else {
    // console.log('Vector store already initialized');
  }
  return vectorStore;
}

router.post("/",
  // ensureAuth, 
  async (req, res) => {
    const { question, tableFilter, topK } = req.body;
    // tableFilter: optional string like "Posts" or "Comments"
    try {
      const vs = await getVectorStore();
      // console.log('Connected...');

      const now = new Date();
      const cutoff = new Date(now - 1000 * 60 * 60 * 24 * 30).toISOString();

      // Build retriever options
      const retrieverOpts = { k: topK || 5 };
      // retrieverOpts.filter = {}
      // if (tableFilter) {
      //   retrieverOpts.filter = { table: tableFilter };
      // }
      // retrieverOpts.filter.ts = { $gte: cutoff }

      const retriever = vs.asRetriever(retrieverOpts);
      // console.log('Ready to run RAG chain...');

      // Prepare the RAG chain
      const documentPrompt = PromptTemplate.fromTemplate(`
        ID:       {id}
        Table:    {table}
        PK:       {pk}
        When:     {timestamp}
        URL:      {url}
        Content:  
        {page_content}`);

      const prompt = PromptTemplate.fromTemplate(
        `You have been asked the following question:
        
        {input}
        
        You previously identified the following sources as being potentially relevant, but you have yet to sort through them:

        {context}
        
        Please provide a answer to the question using only the sources above to guide your answer. You must cite any sources you use (in the format of [1], [2], etc.). Above all else, ONLY use sources if they are directly relevant to the question at hand. If a source is not relevant, do not use it or mention it.

        Rules:
        - Cite your sources in the format [1], [2], etc.
        - When you cite multiple sources at once, format it as e.g. [1][2]
        - List the information of each source below your answer with \n[1] - 'text': 'postUrl'.
        `
      );

      const prompt_test = `
        - NEVER use sources that are irrelevant to the question.
        - If you do not have any sources, say "I did not find any sources that answer this question."
        - If you do have sources but none of them are relevant, say "My sources are not related to your question."`

      const llm = new ChatOpenAI({ modelName: "gpt-4.1-nano", temperature: 0 });

      const combineDocsChain = await createStuffDocumentsChain({
        llm,
        prompt: prompt,
        documentPrompt,
        documentSeparator: "\n---\n",
      });

      const ragChain = await createRetrievalChain({
        retriever,
        combineDocsChain,
      });

      const { answer, context: docs } = await ragChain.invoke({ input: question });
      console.log("Answer:", answer);
      console.log("Docs with metadata:", docs);

      // const contextChain = retriever.pipe(formatDocumentsAsString);
      // const formattedContext = await contextChain.invoke(question);
      // console.log("Formatted Context from chain:", formattedContext);

      // const ragChain = RunnableSequence.from([
      //   {
      //     context: retriever.pipe(formatDocumentsAsString),
      //     question: new RunnablePassthrough(),
      //   },
      //   prompt,
      //   llm,
      //   new StringOutputParser(),
      // ]);

      // // Invoke the chain
      // const answer = await ragChain.invoke(question);
      res.status(200).json({ answer, docs });

    } catch (error) {
      console.error("RAG error:", error);
      res.status(500).json({ error: error.message });
    }
  });

export default router;
