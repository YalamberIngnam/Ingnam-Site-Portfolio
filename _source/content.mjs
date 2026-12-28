/* Everything the site says lives here. Change it, then run: node build.mjs .. */

export const site = {
  url: 'https://yalamberingnam.com.np',
  name: 'Yalamber Ingnam',
  email: 'Yalamberingnam@gmail.com',
  linkedin: 'https://www.linkedin.com/in/yalamberingnam/',
  description:
    'Yalamber Ingnam is a data science researcher in Kathmandu, preparing a master’s thesis on AI that classifies and helps diagnose liver cancer from MRI.',
  cvFile: 'Yalamber-Ingnam-CV.pdf',
};

/* Each project gets its own page at work/<slug>.html. `figure` names a drawing in figures.mjs. */
export const projects = [
  {
    slug: 'heart-disease-risk',
    title: 'Predicting heart disease ten years ahead',
    figure: 'heart',
    summary:
      'I compared seven models on 4,238 patient records. One of the simplest, logistic regression, did best, and accuracy turned out to be the wrong thing to measure.',
    facts: [['Kind', 'Master’s project, MBUST, 2026'], ['Data', '4,238 records, public Framingham teaching set'], ['Tools', 'Python, scikit-learn, imbalanced-learn']],
    numbers: [['0.725', 'Cross-validated AUC'], ['0.693', 'AUC on unseen patients'], ['0.605', 'Recall on unseen patients']],
    sections: [
      ['The question', [
        'Which classical machine learning model best predicts who will develop coronary heart disease within ten years, using only what a routine check-up records? And does scaling the features change the answer?',
      ]],
      ['Why accuracy misleads here', [
        'About 15 in every 100 patients in the data went on to develop heart disease. A model that says “no” to everyone is therefore right about 85% of the time, and finds none of the people it was built to find.',
        'So I judged the models by AUC and recall. Recall matters most, because the costly mistake is missing a patient who is at risk.',
      ]],
      ['How I tested it', [
        'I compared logistic regression, naive Bayes, k-nearest neighbours, a decision tree, a support vector machine, a random forest and gradient boosting under one protocol.',
        'Filling gaps, scaling and SMOTE class balancing all happened inside cross-validation, so nothing from the validation patients leaked into training. A fifth of the data stayed untouched until the end.',
      ]],
      ['What I found', [
        'Logistic regression came first, and the two ensembles did not beat it. Scaling made a meaningful difference to only one model, the support vector machine, which did better without it.',
      ]],
      ['What it can’t do', [
        'An AUC of 0.693 is a modest result. At a recall of 0.605 the model still misses about four in ten patients who go on to develop the disease, so this is a study of method and not a tool for a clinic.',
      ]],
    ],
  },
  {
    slug: 'campus-identification',
    title: 'Recognising who is on campus, in real time',
    figure: 'campus',
    summary:
      'A group-built prototype that finds people on camera, matches the faces it knows and sends the ones it doesn’t to a person for review.',
    facts: [['Kind', 'Master’s group project, MBUST, 2026'], ['Test', '75 frames and 700 recognition attempts'], ['Tools', 'Python, OpenCV, YOLOv8, InsightFace, SQLite, Streamlit']],
    numbers: [['0.943', 'Detection F1-score'], ['2.5%', 'False acceptances'], ['2.6%', 'False rejections'], ['29.5', 'Frames a second, one camera']],
    sections: [
      ['The problem', [
        'A campus camera sees everyone and recognises no one. Our team built a prototype that tells known people from unknown visitors while the video is still running.',
      ]],
      ['How it works', [
        'A pretrained YOLOv8 model finds each person in the frame. ArcFace turns each face into an embedding, a list of numbers that describes it, and the system compares that with the faces already enrolled.',
        'A close match is logged by name. Anyone without one is logged as an unknown visitor for a person to check.',
      ]],
      ['What we measured', [
        'Detection reached an F1-score of 0.943 on 75 frames. Over 700 recognition attempts there were 2.5% false acceptances and 2.6% false rejections, with one camera running at 29.5 frames a second.',
      ]],
      ['What it can’t do', [
        'This was a small test of a prototype. Seventy-five frames can’t show how it would behave in poor light, in crowds or across many cameras.',
      ]],
    ],
  },
  {
    slug: 'hospital-canteen',
    title: 'Two apps for a hospital canteen',
    figure: 'canteen',
    summary:
      'At Ehani Technologies I built the complete front end of an ordering system for Sushma Koirala Memorial Hospital: one app for customers, one for canteen staff.',
    facts: [['Kind', 'Professional work, Ehani Technologies'], ['For', 'Sushma Koirala Memorial Hospital'], ['Tools', 'Flutter, Dart, Provider, BLoC, REST']],
    sections: [
      ['The job', [
        'The canteen needed a way for people to order and a way for staff to keep up. That became two apps that share one view of every order. I designed and built the front end of both.',
      ]],
      ['For customers', [
        'People browse the menu, fill a cart, place an order and follow its status until it is ready.',
      ]],
      ['For the canteen', [
        'Staff work from an order queue, move each order through its stages, and add or change items on the menu.',
      ]],
      ['How it’s built', [
        'Both apps are written in Flutter and split into presentation, domain and data layers, so screens don’t depend on how the data arrives. Provider and BLoC keep the two sides in step, and the apps talk to the server over REST.',
      ]],
    ],
  },
  {
    slug: 'late-orders',
    title: 'What makes an online customer unhappy',
    figure: 'olist',
    summary:
      'Across 95,824 orders from the Brazilian marketplace Olist, late delivery went with bad reviews. Price and freight cost barely mattered.',
    facts: [['Kind', 'Master’s project, MBUST, 2026'], ['Data', '95,824 orders, public Olist data'], ['Tools', 'Python, pandas, matplotlib, seaborn']],
    numbers: [['4.29', 'Average stars, on time'], ['2.27', 'Average stars, late']],
    sections: [
      ['The question', [
        'Online shops get plenty of low ratings and guess at the reasons. I wanted to see which part of an order goes with a bad review.',
      ]],
      ['What I did', [
        'Olist publishes its data as a set of linked tables. I merged and cleaned them into one table of 95,824 orders, then worked out features from it, including whether each order arrived late.',
      ]],
      ['What I found', [
        'Orders that arrived late averaged 2.27 stars, against 4.29 for orders that arrived on time. Price and freight cost showed almost no relationship with the rating.',
      ]],
      ['What it can’t show', [
        'This is a pattern in past orders and not an experiment. Late orders may differ in other ways too, such as distance or the kind of product.',
      ]],
    ],
  },
  {
    slug: 'hotel-cancellations',
    title: 'Where hotel bookings fall through',
    figure: 'hotel',
    summary:
      'An interactive Power BI dashboard on 119,390 bookings. More than a third were cancelled, and the dashboard shows which kinds.',
    facts: [['Kind', 'Master’s project, MBUST, 2026'], ['Data', '119,390 hotel bookings'], ['Tools', 'Power BI, Power Query, DAX']],
    numbers: [['37%', 'Of bookings cancelled'], ['119,390', 'Bookings in the data']],
    sections: [
      ['The question', [
        'A cancelled room is hard to sell again at short notice. A hotel manager needs to see where cancellations come from without reading a spreadsheet of 119,390 rows.',
      ]],
      ['What I built', [
        'A two-page interactive dashboard. It breaks the cancellation rate down by hotel, market segment and customer type.',
        'Underneath is a star schema, one table of bookings surrounded by small tables that describe them, cleaned in Power Query and measured in DAX.',
      ]],
      ['What it shows', [
        'Overall, 37% of bookings were cancelled, and the rate varied by hotel, market segment and customer type.',
      ]],
    ],
  },
  {
    slug: 'smart-waste-nepal',
    title: 'A waste collection service for Nepali cities',
    figure: 'waste',
    summary:
      'A business concept for an AI-supported platform where waste is reported and collected in Nepali municipalities.',
    facts: [['Kind', 'Business concept, MBUST, 2026'], ['Output', 'Pitch, business model and roadmap'], ['Skills', 'Stakeholder analysis, business modelling']],
    sections: [
      ['The idea', [
        'Smart Waste Nepal is a proposed platform for municipalities, where waste is reported and collected with help from AI.',
      ]],
      ['What I prepared', [
        'A pitch covering the business model, the people and organisations involved, and a roadmap in five phases.',
      ]],
      ['Where it stands', [
        'It is a concept. There is no working app or trained model yet.',
      ]],
    ],
  },
];

export const earlier = [
  ['Facial expression recognition', 'A pretrained YOLO model applied to facial images from the FER2013 dataset.'],
  ['Product recommender', 'Built for an e-commerce site with collaborative filtering and content-based methods, on Amazon product review data.'],
  ['Mobile apps', 'A ride-sharing app for iOS in Swift, a drawing app for Android in Kotlin, and a chat app for desktop and Android in Java.'],
  ['5G handover', 'A study of how fifth-generation networks hand a phone from one cell to the next.'],
];

/* start and end are years; .83 is roughly November. With no `to`, it runs until today. */
export const timeline = [
  { kind: 'study', role: 'MAS by Research in Data Science', place: 'Madan Bhandari University of Science and Technology', dates: 'May 2026 to now', from: 2026.33, note: 'Thesis on AI for liver cancer in MRI.' },
  { kind: 'work', role: 'Mobile Application Developer', place: 'Ehani Technologies', dates: 'April 2024 to now, part-time', from: 2024.25, note: 'Flutter apps, including the hospital canteen system and an alumni network.' },
  { kind: 'work', role: 'Oracle Database Administrator', place: 'World Distribution Nepal', dates: 'December 2022 to March 2024', from: 2022.92, to: 2024.25, note: 'Kept enterprise databases running, backed up and recoverable.' },
  { kind: 'work', role: 'Android Developer', place: 'Chronelab Technologies', dates: 'November 2021 to December 2022', from: 2021.83, to: 2022.92, note: 'Native Android apps for finance and healthcare.' },
  { kind: 'study', role: 'BEng Computing, First Class with Honours', place: 'University of Northampton, at Nami College', dates: '2018 to 2021', from: 2018, to: 2021.83, note: 'Specialised in computer network engineering.' },
];

export const research = {
  title: 'AI that classifies and helps diagnose liver cancer from MRI',
  formal: 'Magnetic resonance imaging (MRI) based artificial intelligence modeling for liver cancer classification and diagnosis',
  interests: ['Medical image analysis', 'Liver cancer detection and classification', 'Radiomics and prognosis', 'Medical multimodal data', 'Vision-language models in healthcare'],
};

/* ---------- the MRI policy review: its own page, slides and 3D presentation ---------- */
export const mri = {
  title: 'Can AI researchers collect MRI data in Nepal?',
  teaser: 'Yes, with each patient’s consent. For my Development Policy course I read Nepal’s privacy law and ethics guidelines, and suggested five changes that would make the rules clear.',
  lede: 'A review of Nepal’s law and ethics guidelines, for researchers who want to build AI models from patients’ scans.',
  answer: [
    ['With consent', 'Allowed. The patient must first be told the purpose, the method and the protection.'],
    ['Without consent', 'Only if an ethics committee waives it, for example for anonymised, retrospective scans.'],
    ['At a public body', 'It may be blocked. Health data is sensitive information, and research is not among the exceptions.'],
  ],
  changes: [
    'Pass a Personal Data Protection Act, with an independent authority.',
    'Amend section 27(3) of the Privacy Act so public hospitals and universities can use health data for ethics-approved research.',
    'Define anonymised data, with a standard for medical images.',
    'Add an annex on AI and medical imaging to the national ethics guidelines.',
    'Create one national imaging repository, with one approval process.',
  ],
  note: 'Coursework, December 2026. This is my reading of the law and not legal advice. The images are made in code, and no patient data was used.',
  slidesFile: 'MRI-data-in-Nepal-slides.pdf',
  slides: [
    'Can AI researchers collect MRI data in Nepal?',
    'Small liver lesions are easy to miss',
    'Liver cancer costs lives and livelihoods',
    'Finding it early costs about half as much',
    'Four measures are under way, and AI is the newest',
    'AI studies now learn from thousands of patients',
    'Our research helps radiologists read the MRI',
    'Can a researcher lawfully collect patients’ MRI scans to build an AI model?',
    'Nepal’s AI plans are moving faster than its data rules',
    'The answer is yes, with each patient’s consent',
    'Measured against six OECD elements, Nepal has six gaps',
    'Five changes would close the gaps',
    'Until then, my thesis takes the safe path',
    'Nepal does not forbid AI research on MRI data, but no single law clearly permits it.',
    'References: liver cancer and AI',
    'References: policy review',
  ],
};

/* ---------- the CV page: the CV in full ---------- */
export const cv = {
  profile:
    'Master’s research student preparing a thesis on artificial intelligence for classifying and diagnosing liver cancer from MRI, with a focus on hepatocellular carcinoma and a proposed Nepali MRI dataset. Recent projects include heart disease risk prediction from clinical data and a real-time computer vision system built with pretrained deep learning models. Background in computing, with practical experience in Oracle database administration, Android development and Python.',
  education: [
    { what: 'Master of Applied Science (MAS) by Research in Data Science', where: 'Madan Bhandari University of Science and Technology, Nepal', when: 'May 2026 to present' },
    {
      what: 'Bachelor of Engineering in Computing (Computer Network Engineering), First Class with Honours', where: 'University of Northampton, UK, taught at Nami College (Naaya Aayam Multi-Disciplinary Institute), Kathmandu', when: '2018 to 2021',
      points: ['Relevant modules: Artificial Intelligence Techniques (B+), Databases 2 (A), Mobile Computing (A).', 'Dissertation: IoT-Enabled Cooperative Blind-Curve Safety for Hilly Road and Automated Road Surface Anomaly Monitoring with GSM-Based Remote Reporting.', 'Recognised by Tribhuvan University as equivalent to its Bachelor’s Degree (IT).']
    },
    { what: 'Higher secondary (Grades XI and XII), Science', where: 'Little Angels’ Secondary School, Hattiban, Lalitpur', when: 'Completed 2018' },
    { what: 'School Leaving Certificate (SLC)', where: 'Cambridge Public High School, Old Baneshwor, Kathmandu', when: 'Completed 2016' },
  ],
  projects: [
    ['Master’s projects, MBUST (2026)', [
      ['Ten-year heart disease risk prediction', 'Compared seven machine learning models on 4,238 patient records from a public Framingham teaching dataset, with preprocessing and class balancing kept inside cross-validation to prevent data leakage. Logistic regression performed best (cross-validated AUC 0.725, test AUC 0.693, test recall 0.605).', 'scikit-learn, imbalanced-learn (SMOTE), clinical data preprocessing, model evaluation'],
      ['Real-time campus identification system (group project)', 'Worked in a team to build a prototype that detects people with pretrained YOLOv8, matches faces using ArcFace embeddings, and logs unknown visitors for human review. In a small test it reached a detection F1-score of 0.943 on 75 frames, with 2.5% false acceptances and 2.6% false rejections over 700 recognition attempts, at 29.5 frames per second on one camera.', 'Python, OpenCV, YOLOv8, InsightFace, SQLite, Streamlit, BeautifulSoup'],
      ['Customer dissatisfaction analysis, Olist e-commerce data', 'Merged and cleaned a public relational dataset and analysed 95,824 orders. Late orders averaged 2.27 stars against 4.29 for on-time orders, while price and freight cost showed almost no relationship with ratings.', 'pandas, matplotlib, seaborn, feature engineering, exploratory data analysis'],
      ['Hotel booking and cancellation dashboard', 'Built an interactive two-page Power BI dashboard on 119,390 bookings, showing a 37% cancellation rate and its variation by hotel, market segment and customer type.', 'Power BI, Power Query, DAX, star-schema data modelling'],
      ['Smart Waste Nepal (business concept)', 'Prepared a pitch for an AI-supported waste reporting and collection platform for Nepali municipalities, covering the business model, stakeholders and a five-phase roadmap.', 'problem framing, stakeholder analysis, business modelling, presentation'],
      ['Policy review: can AI researchers collect MRI data in Nepal?', 'Reviewed Nepal’s Privacy Act, 2075 and the Nepal Health Research Council’s 2022 ethical guidelines against six OECD elements for health data governance, and recommended five changes. Prepared as a slide deck and a 3D presentation.', 'policy analysis, health data governance, presentation'],
    ]],
    ['Earlier projects', [
      ['Facial expression recognition', 'Applied a pretrained YOLO deep learning model to facial images from the FER2013 dataset.'],
      ['Product recommender system', 'Built for an e-commerce site using collaborative filtering and content-based methods on Amazon product review data.'],
      ['Mobile applications', 'A ride-sharing app for iOS (Swift), a drawing app for Android (Kotlin), and a chat application for desktop and Android (Java).'],
      ['5G handover research', 'Studied handover mechanisms in fifth-generation cellular networks.'],
    ]],
  ],
  jobs: [
    {
      role: 'Mobile Application Developer', place: 'Ehani Technologies', when: 'April 2024 to present, currently part-time', points: [
        'Designed and developed cross-platform mobile applications using Flutter and Dart, applying Clean Architecture, MVVM (Model–View–ViewModel) and SOLID design principles.',
        'Structured applications into presentation, domain and data layers, implementing separation of concerns, dependency injection and the Repository Pattern to improve maintainability and testability.',
        'Designed and implemented the complete frontend architecture of a dual-application canteen management system for Sushma Koirala Memorial Hospital, comprising customer-facing and canteen management applications.',
        'Developed customer-facing modules for menu browsing, cart management, order submission and order status tracking.',
        'Engineered administrative interfaces supporting order queue management, menu CRUD operations and state-driven order lifecycle management.',
        'Implemented reactive state management using Provider and BLoC, enabling consistent application state and event-driven UI updates.',
        'Integrated RESTful APIs within a client-server architecture, implementing asynchronous HTTP communication, JSON serialisation, request interceptors and centralised exception handling.',
        'Utilised Dart Futures, Streams and asynchronous programming techniques to perform non-blocking I/O operations and maintain UI responsiveness.',
        'Developed an alumni networking platform connecting alumni and current students through user-generated content, dynamic news feeds and social interactions.',
        'Implemented reusable widget libraries, modular feature-based components and local caching mechanisms to improve application performance and scalability.',
        'Integrated authentication, session persistence and event-driven push notification services using JWT and Firebase Cloud Messaging.']
    },
    {
      role: 'Oracle Database Administrator', place: 'World Distribution Nepal', when: 'December 2022 to March 2024', points: [
        'Administered and monitored enterprise relational database infrastructure supporting mission-critical systems for Nepal Telecom, Nepal Police and other institutional clients.',
        'Worked with Oracle Database architecture, including instance architecture, memory structures (SGA and PGA), background processes, logical storage structures and physical database files.',
        'Assisted in upgrading the Nepal Telecommunications Authority’s enterprise Oracle Database to Oracle 19c, including compatibility assessments, pre-upgrade analysis and post-upgrade validation.',
        'Supported high-availability and disaster recovery architectures using Oracle Real Application Clusters (RAC) and Oracle Data Guard across primary and disaster recovery environments.',
        'Monitored distributed database infrastructure, including redo log transportation, standby database synchronisation, replication latency and database availability.',
        'Managed Oracle Automatic Storage Management (ASM), disk groups, tablespaces and datafiles to support storage allocation and capacity planning.',
        'Executed database backup and recovery procedures using RMAN, including full and incremental backups, archived redo log management and recovery validation.',
        'Conducted database performance engineering using AWR, ADDM and ASH reports to identify inefficient SQL statements, resource contention, database wait events and I/O bottlenecks.',
        'Analysed SQL execution plans, indexing strategies and query optimisation techniques to improve data retrieval efficiency.',
        'Investigated transaction-level issues involving database locks, blocking sessions, concurrency and resource contention.',
        'Administered database security through role-based access control (RBAC), user privileges, authentication policies and least-privilege principles.',
        'Performed logical data migration and schema-level data transfers using Oracle Data Pump.',
        'Developed SQL, PL/SQL and Linux shell scripts to automate database monitoring, health assessments and administrative workflows.',
        'Conducted production incident investigation and root cause analysis using database alert logs, trace files and dynamic performance views.']
    },
    {
      role: 'Android Developer', place: 'Chronelab Technologies', when: 'November 2021 to December 2022', points: [
        'Developed and maintained native Android applications using Java, Kotlin and Android SDK within a layered MVVM software architecture.',
        'Applied the Repository Pattern to separate remote API communication, local data persistence and application business logic.',
        'Developed lifecycle-aware application components using Android Jetpack, ViewModel and LiveData to manage reactive data flows and UI state.',
        'Resolved UI rendering defects and layout inconsistencies in the Sahakari cooperative financial services application using XML, Material Design and third-party UI libraries.',
        'Optimised asynchronous network operations across financial and healthcare applications using Kotlin Coroutines, Java multithreading and background execution mechanisms.',
        'Improved application responsiveness by separating network and I/O operations from the Android main thread, reducing the risk of Application Not Responding (ANR) errors.',
        'Integrated RESTful services using Retrofit, OkHttp and Gson within a client-server architecture, implementing asynchronous request handling and JSON deserialisation.',
        'Contributed to a real-time messaging module using an event-driven communication architecture, supporting asynchronous message transmission and dynamic conversation updates.',
        'Implemented local data persistence and caching mechanisms using Room, SQLite and SharedPreferences.',
        'Investigated application performance, runtime exceptions and memory consumption using Android Studio Profiler, Logcat and debugging tools.',
        'Refactored existing application components following object-oriented design principles, modular programming and separation of concerns.']
    },
  ],
  skills: [
    ['Machine learning', 'scikit-learn, imbalanced-learn; classification (logistic regression, SVM, k-NN, Naive Bayes, decision tree, random forest, gradient boosting), SMOTE for class imbalance, feature scaling, leakage-safe pipelines, recommender systems'],
    ['Model evaluation', 'cross-validation, ROC-AUC, precision, recall, F1-score, mAP, false acceptance and rejection rates'],
    ['Computer vision', 'OpenCV, pretrained YOLOv8 and InsightFace (ArcFace) models, face embeddings, cosine similarity matching, real-time video processing'],
    ['Data analysis', 'pandas, NumPy, Jupyter; data cleaning, missing-value imputation, feature engineering, outlier analysis, principal component analysis, web scraping (BeautifulSoup)'],
    ['Visualisation and dashboards', 'Power BI (Power Query, DAX, star-schema modelling), matplotlib, seaborn, Streamlit'],
    ['Programming', 'Python, Java, Kotlin, Dart, Swift, SQL, PL/SQL, Bash'],
    ['Databases', 'Oracle Database 19c (RAC, Data Guard, ASM, RMAN, Data Pump, AWR, ADDM, ASH, OPatch, SQL*Plus), SQLite, database design, high availability, disaster recovery, replication, transaction management'],
    ['Mobile development', 'Flutter (Provider, BLoC), Android SDK, Jetpack, XML, Kotlin Coroutines, Retrofit, OkHttp, Gson, Room, WebSocket, REST APIs, JWT, Firebase Cloud Messaging, iOS (Swift)'],
    ['Software architecture', 'Clean Architecture, MVVM, Repository and Observer patterns, dependency injection, SOLID, object-oriented and asynchronous programming, client-server and event-driven design'],
    ['Systems and tools', 'Linux administration, SSH, Windows Server, Microsoft Azure, Git, Gradle'],
  ],
};
