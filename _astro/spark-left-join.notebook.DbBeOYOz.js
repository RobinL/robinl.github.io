const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["_astro/spark-ui.Ci7APr1y.js","_astro/NotebookCellProvider.Wby6q966.js","_astro/preload-helper.CVfkMyKi.js","_astro/jsx-runtime.2QljsZpQ.js","_astro/index.CTavmFSV.js","_astro/step.BThr63Mb.js"])))=>i.map(i=>d[i]);
import{_ as u}from"./preload-helper.CVfkMyKi.js";function l(t,e=()=>null){const a=t.module();l.FileAttachment&&a.variable().define("FileAttachment",[],()=>l.FileAttachment);for(const o of l.cells){const i=o.inputs??[],r=o.output;if(o.outputs?.length){const s=`cell ${o.id}`;a.variable(e(null)).define(s,i,o.body);for(const n of o.outputs)a.variable(!0).define(n,[s],d=>d[n])}else if(r)if(o.autoview){const s=r.slice(7),n=`viewof ${s}`;a.variable(e(n)).define(n,i,o.body),a.variable(e(s)).define(s,["Generators",n],(d,h)=>d.input(h))}else a.variable(e(r)).define(r,i,o.body);else a.variable(e(null)).define(i,o.body)}return a}Object.assign(l,{title:"Understanding the Spark UI by example: the Left Join",FileAttachment:void 0,cells:[{id:1,mode:"js",body:async()=>{const{leftJoinHtml:t,renderSparkPlan:e,renderSparkMetadata:a,sparkStyles:o}=await u(()=>import("./spark-ui.Ci7APr1y.js"),__vite__mapDeps([0,1,2,3,4,5])).then(i=>{if(!("leftJoinHtml"in i))throw new SyntaxError("export 'leftJoinHtml' not found");if(!("renderSparkPlan"in i))throw new SyntaxError("export 'renderSparkPlan' not found");if(!("renderSparkMetadata"in i))throw new SyntaxError("export 'renderSparkMetadata' not found");if(!("sparkStyles"in i))throw new SyntaxError("export 'sparkStyles' not found");return i});return{leftJoinHtml:t,renderSparkPlan:e,renderSparkMetadata:a,sparkStyles:o}},inputs:[],outputs:["leftJoinHtml","renderSparkPlan","renderSparkMetadata","sparkStyles"],output:void 0,display:!0,autodisplay:!1,autoview:void 0,files:[]},{id:2,mode:"js",body:(t,e)=>(t(e`# Understanding the Spark UI by example: the Left Join`),{title:null}),inputs:["display","md"],outputs:["title"],output:void 0,display:!0,autodisplay:!1,autoview:void 0,files:[]},{id:3,mode:"js",body:(t,e)=>(t(e`

### Introduction 

The Spark UI is an invaluable tool to help understand and improve the performance of Spark jobs. This post uses the example of a left join to help build an understanding of what it can offer.

Note: This post is best viewed on a desktop computer. 

### Accessing the UI

If you are running Spark locally, the Spark UI is available at http://localhost:4040/. Further information about where to find it are [here](https://spark.apache.org/docs/latest/monitoring.html).  

In this post, I reproduce the contents of the SQL tab of the UI, but I've added additional details and explanations in the hover-over tooltips to help interpret what's going on.

### Setup

We will use the airlines dataset (downloaded from [here](https://blog.cloudera.com/analyzing-us-flight-data-on-amazon-s3-with-sparklyr-and-apache-spark-2-0/)) as an example. See [here](https://github.com/RobinL/understanding_spark_ui/blob/master/02_process_airlines.ipynb) for how I pre-processed the data.

This is composed of a large fact table of 123,534,969 flights, and a smaller dimension table of the details of 3,376 airports.

We will join these two tables together in Spark using the following SQL (see [here](https://github.com/RobinL/understanding_spark_ui/blob/master/03_left_join.ipynb) for full code):

\`\`\`sql
SELECT flights.carrier, airports.iata, airports.airport as destination
FROM flights 
LEFT JOIN airports
on flights.dest = airports.iata
WHERE flights.origin = 'LAX'
\`\`\`


### Interactive Spark UI

The SQL tab in the Spark UI gives the highest-level overview of how Spark has converted the SQL query into a physical execution plan.  This is a graphical equivalent to the physical plan you can see if you type: \`spark.sql(sql_statement).explain()\`.  The SQL tab appears once you've run at least one query.

For this query, you will see the following diagram.  You can hover over the various nodes in the below diagram for a detailed explanation.

Technical note: To make this post more informative, I've asked Spark to use a [sort merge join](https://stackoverflow.com/questions/50019457/why-does-spark-planner-prefer-sort-merge-join-over-shuffled-hash-join). In reality, the airports table is small enough to use a [broadcast hash join](https://jaceklaskowski.gitbooks.io/mastering-spark-sql/spark-sql-joins-broadcast.html).



`),{intro:null}),inputs:["display","md"],outputs:["intro"],output:void 0,display:!0,autodisplay:!1,autoview:void 0,files:[]},{id:4,mode:"js",body:()=>({exchange:"Spark has seen the left join on `dest`.  In order to perform this join, data needs to be sorted by the `dest` column.  Spark uses a hash partition using the default 200 shuffle partitions (see original tooltip) to split the data between executors.  The data from both the `parquet` and the `csv` file will be hashpartitioned on the `dest` field. This means data from the same `dest` ends up on the same executor node (computer), meaning that this part of data can be joined without further shuffles.\n\nThis process will work well if the data is evenly distributed across `dest` values. We can get an indication of whether this is the case from the timings: if the maximum timing is much greater than the median, we probably have a problem."}),inputs:[],outputs:["exchange"],output:void 0,display:!0,autodisplay:!1,autoview:void 0,files:[]},{id:5,mode:"js",body:t=>({annotations:{cluster_7:`Spark has generated optimised Java code that combines three operations:  read the data, filter it, and select the requested columns (project).  Since the incoming data is in multiple files, Spark will be able to perform these operations in parallel.

The timings are  \`28.9 s (302 ms, 1.2 s, 2.3 s)\`.  These numbers are total (min, median, max).  They give us basic information about how effectively parallelisation has worked.  A large disparity between median and max may be indicative of data skew (i.e. one part of the data taking a lot longer to process than others, and thereby holding up the whole operation)
`,node_10:"Spark has used predicate pushdown on the `WHERE flights.origin = 'LAX` part of the query to optimise the file read.  This allows Spark to filter data out as it is read in.  In this case Spark is able to exploit  the metadata headers of the Parquet files that contain information about the data contents of the file.  This allows Spark to skip reading large parts of the Parquet files.  ",node_9:"In addition to filtering on the `WHERE` condition, Spark filters out any data which is NULL in the field which we are joining on.",cluster_14:"Note the timings are all the same.  This is a pretty big clue that Spark has not parallelised this step.  This is because there's a small csv file on disk, which is below Spark's size threshold for parallelisation.",node_6:t,node_13:t,node_3:"Where one 'side' of the join is small, like the `airports` table, Spark would usually use a broadcast hash join, whereby the whole of the airports table is broadcast to each compute node.  This avoids the need to shuffle the larger `flights` table.  To make this example more interesting, I forced it not to use the broadcast join by setting the config option `spark.sql.autoBroadcastJoinThreshold` to `0`.   The `SortMergeJoin` is the standard join that Spark 2.0+ uses when both sides of the join are large.   See https://stackoverflow.com/questions/50019457/why-does-spark-planner-prefer-sort-merge-join-over-shuffled-hash-join for more information."}}),inputs:["exchange"],outputs:["annotations"],output:void 0,display:!0,autodisplay:!1,autoview:void 0,files:[]},{id:6,mode:"js",body:(t,e,a,o)=>(t(e(a,o)),{plan:null}),inputs:["display","renderSparkPlan","leftJoinHtml","annotations"],outputs:["plan"],output:void 0,display:!0,autodisplay:!1,autoview:void 0,files:[]},{id:7,mode:"js",body:(t,e)=>(t(e`## Parallelisation

We already know that Spark is able to execute much of its work in parallel, within the nodes of the DAG.  However, the speedup that parallelism gives us for these individual operations such as sorts or aggregates is often limited by the need to partition and shuffle data.  

The diagram helps us understand a higher level of parallelism that can happening between parts of the workflow, which often does not suffer from this 'speed limit', and which we should often seek to maximise.

In this case, the two leaf nodes at the top of the diagram show that the two input tables can be processed in parallel, right up until the join.  The data is read, filtered, and then sorted, and this can happen completely independently.  It's only at the 'SortMergeJoin' node that these two processes need to wait for each other to complete.


In more complex jobs, there may be 10s of these leaf nodes, and it may be possible to adjust your code to make them stay independent for longer.




`),{parallelisation:null}),inputs:["display","md"],outputs:["parallelisation"],output:void 0,display:!0,autodisplay:!1,autoview:void 0,files:[]},{id:8,mode:"js",body:(t,e)=>(t(e`## Other parts of the Spark UI

The SQL tab of the Spark UI provides the highest-level overview of the execution of your Spark program.  

The rest of the UI provides more details at different levesl.  

- A given Spark SQL query may be broken into one or more jobs.  Each job corresponds to a single RDD action.  For example, if your query contains a scalar subquery, your query will produce [multiple jobs](https://youtu.be/ywPuZ_WrHT0?t=416) because that subquery will be executed independently and the results will be sent across the cluster.

 The query in this example corresponds to a single job, because it corredponds to a single RDD action - the write back to the file system.

- Jobs are divided into "stages" based on the shuffle boundary. A stage is a collection of tasks that run the same code, each on a different subset of the data. 

- Each stage is further divided into tasks based on the number of partitions in the RDD. So tasks are the smallest units of work for Spark. Every task inside a stage does the exact same thing, only on a different segment of the data. 

To delve further into the functioning of this left join, I would usually do the following:

- Navigate to the jobs tab, to see more information about the stages of the job
- Click through to the stages of the job, to better understand the amount of parallelism being used (as represented by the number of tasks), and to get further information about data skew (e.g. by looking at the percentiles in the in 'stages' tab.

`),{other_parts:null}),inputs:["display","md"],outputs:["other_parts"],output:void 0,display:!0,autodisplay:!1,autoview:void 0,files:[]},{id:11,mode:"js",body:(t,e)=>(t(e`## References and useful resources:

[Youtube: Apache Spark Core—Deep Dive—Proper Optimization Daniel Tomes](https://www.youtube.com/watch?v=daXEp4HmS-E&t=3868s)

[Youtube: A Deep Dive into Query Execution Engine of Spark SQL - Maryann Xue](https://www.youtube.com/watch?v=ywPuZ_WrHT0)

[Youtube: A Deep Dive into Query Execution Engine of Spark SQL - continued](https://www.youtube.com/watch?v=BqCW5OxMP4I&t=2s)

[Youtube: A Deep Dive into Spark SQL's Catalyst Optimizer with Yin Huai](https://www.youtube.com/watch?v=RmUn5vHlevc)


[Spark Shuffle and Spill Explained - Chendi Xue](https://xuechendi.github.io/2019/04/15/Spark-Shuffle-and-Spill-Explained)

[Visual API](https://training.databricks.com/visualapi.pdf)
`),{references:null}),inputs:["display","md"],outputs:["references"],output:void 0,display:!0,autodisplay:!1,autoview:void 0,files:[]},{id:12,mode:"js",body:(t,e)=>(t(e()),{mystyles:null}),inputs:["display","sparkStyles"],outputs:["mystyles"],output:void 0,display:!0,autodisplay:!1,autoview:void 0,files:[]},{id:13,mode:"js",body:(t,e,a)=>(t(e(a)),{metadata:null}),inputs:["display","renderSparkMetadata","leftJoinHtml"],outputs:["metadata"],output:void 0,display:!0,autodisplay:!1,autoview:void 0,files:[]}]});export{l as default};
