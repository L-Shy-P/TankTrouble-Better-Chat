// TankTrouble Better Chat — Popup (V4.2.0)

var BASE = "https://github.com/L-Shy-P/TankTrouble-Better-Chat";

var T = {
  on:    { en:"Encode Messages", zh:"编码消息", ja:"メッセージをエンコード", ko:"메시지 인코딩", ru:"Кодировать сообщения", ar:"ترميز الرسائل", fr:"Encoder les messages", es:"Codificar mensajes", de:"Nachrichten kodieren", pt:"Codificar mensagens", vi:"Mã hóa tin nhắn", bn:"বার্তা এনকোড করুন" },
  onD:   { en:"Encode non-ASCII characters into Unicode escapes", zh:"把非 ASCII 字符编码成 Unicode 码的形式", ja:"非 ASCII 文字を Unicode エスケープに変換", ko:"비 ASCII 문자를 유니코드 이스케이프로 변환", ru:"Кодировать не-ASCII символы в Unicode-последовательности", ar:"ترميز الأحرف غير ASCII إلى تسلسلات يونيكود", fr:"Encoder les caractères non-ASCII en séquences Unicode", es:"Codificar caracteres no ASCII en secuencias Unicode", de:"Nicht-ASCII-Zeichen in Unicode-Escapes kodieren", pt:"Codificar caracteres não-ASCII em sequências Unicode", vi:"Mã hóa ký tự không phải ASCII thành chuỗi Unicode", bn:"নন-ASCII অক্ষরকে ইউনিকোড এস্কেপে এনকোড করুন" },
  sig:   { en:"Signature", zh:"扩展签名", ja:"署名", ko:"서명", ru:"Подпись", ar:"توقيع", fr:"Signature", es:"Firma", de:"Signatur", pt:"Assinatura", vi:"Chữ ký", bn:"স্বাক্ষর" },
  sigD:  { en:"Append [Chat Unblocker] tag for non-users", zh:"为未安装扩展的玩家显示签名", ja:"未インストールのプレイヤーに署名を表示", ko:"확장을 설치하지 않은 플레이어에게 서명 표시", ru:"Показать подпись для игроков без расширения", ar:"إظهار توقيع للاعبين بدون الملحق", fr:"Afficher la signature pour les joueurs sans extension", es:"Mostrar firma para jugadores sin extensión", de:"Signatur für Spieler ohne Erweiterung anzeigen", pt:"Mostrar assinatura para jogadores sem extensão", vi:"Thêm thẻ [Chat Unblocker] cho người chưa cài tiện ích", bn:"অন্য ব্যবহারকারীদের জন্য [Chat Unblocker] ট্যাগ যোগ করুন" },
  ver:   { en:"Version Tag", zh:"版本号", ja:"バージョンタグ", ko:"버전 태그", ru:"Тег версии", ar:"علامة الإصدار", fr:"Tag de version", es:"Etiqueta de versión", de:"Versionstag", pt:"Tag de versão", vi:"Thẻ phiên bản", bn:"সংস্করণ ট্যাগ" },
  verD:  { en:"Show \" | v4.2.0\" etc. version tags in decoded messages", zh:"在解码消息中显示\" | v4.2.0\"等版本号标识", ja:"デコードされたメッセージに\" | v4.2.0\"などのバージョンタグを表示", ko:"디코딩된 메시지에\" | v4.2.0\" 등의 버전 태그 표시", ru:"Показывать \" | v4.2.0\" и другие теги версий в декодированных сообщениях", ar:"إظهار \" | v4.2.0\" وغيرها من علامات الإصدار في الرسائل المفككة", fr:"Afficher \" | v4.2.0\" etc. dans les messages décodés", es:"Mostrar \" | v4.2.0\" etc. etiquetas de versión en mensajes decodificados", de:"\" | v4.2.0\" usw. Versionstags in dekodierten Nachrichten anzeigen", pt:"Mostrar \" | v4.2.0\" etc. tags de versão em mensagens decodificadas", vi:"Hiện thẻ phiên bản như \" | v4.2.0\" trong tin nhắn đã giải mã", bn:"ডিকোড করা বার্তায় \" | v4.2.0\" ইত্যাদি সংস্করণ ট্যাগ দেখান" },
  sigLock:{ en:"Signature is required in V1.2 mode", zh:"V1.2模式下签名必须开启", ja:"V1.2モードでは署名が必要です", ko:"V1.2 모드에서는 서명이 필요합니다", ru:"Подпись обязательна в режиме V1.2", ar:"التوقيع مطلوب في وضع V1.2", fr:"La signature est requise en mode V1.2", es:"La firma es requerida en modo V1.2", de:"Signatur ist im V1.2-Modus erforderlich", pt:"Assinatura é obrigatória no modo V1.2", vi:"Bắt buộc bật chữ ký ở chế độ V1.2", bn:"V1.2 মোডে স্বাক্ষর আবশ্যক" },
  sigV1Warn:{ en:"Warning: If you turn off the signature, V1.2 users will not be able to see your message content.", zh:"警告：关闭签名后，V1.2用户将无法看到你的消息内容。", ja:"警告：署名をオフにすると、V1.2ユーザーはメッセージ内容を表示できません。", ko:"경고: 서명을 끄면 V1.2 사용자는 메시지 내용을 볼 수 없습니다.", ru:"Внимание: Если вы отключите подпись, пользователи V1.2 не смогут видеть ваши сообщения.", ar:"تحذير: إذا قمت بإيقاف التوقيع، لن يتمكن مستخدمو V1.2 من رؤية محتوى رسالتك.", fr:"Avertissement : Si vous désactivez la signature, les utilisateurs V1.2 ne pourront pas voir votre message.", es:"Advertencia: Si desactivas la firma, los usuarios V1.2 no podrán ver tu mensaje.", de:"Warnung: Wenn du die Signatur ausschaltest, können V1.2-Nutzer deine Nachricht nicht sehen.", pt:"Aviso: Se você desativar a assinatura, os usuários V1.2 não poderão ver sua mensagem.", vi:"Cảnh báo: Nếu tắt chữ ký, người dùng V1.2 sẽ không thấy nội dung tin nhắn của bạn.", bn:"সতর্কতা: স্বাক্ষর বন্ধ করলে V1.2 ব্যবহারকারীরা আপনার বার্তার বিষয়বস্তু দেখতে পাবে না।" },
  fmt:   { en:"Message Format", zh:"消息格式", ja:"メッセージ形式", ko:"메시지 형식", ru:"Формат сообщения", ar:"تنسيق الرسالة", fr:"Format du message", es:"Formato del mensaje", de:"Nachrichtenformat", pt:"Formato da mensagem", vi:"Định dạng tin nhắn", bn:"বার্তার ফরম্যাট" },
  fmtD:  { en:"V2.x recommended; V1.2 may be blocked", zh:"推荐V2.x；V1.2可能被服务器拦截", ja:"V2.x推奨。V1.2はブロックされる可能性あり", ko:"V2.x 권장. V1.2는 서버에서 차단될 수 있음", ru:"Рекомендуется V2.x; V1.2 может быть заблокирован", ar:"يوصى بـ V2.x؛ قد يتم حظر V1.2", fr:"V2.x recommandé ; V1.2 peut être bloqué", es:"V2.x recomendado; V1.2 puede ser bloqueado", de:"V2.x empfohlen; V1.2 kann blockiert werden", pt:"V2.x recomendado; V1.2 pode ser bloqueado", vi:"Khuyến nghị dùng V2.x; V1.2 có thể bị chặn", bn:"V2.x প্রস্তাবিত; V1.2 ব্লক হতে পারে" },
  lang:  { en:"Page Language", zh:"页面语言", ja:"ページ言語", ko:"페이지 언어", ru:"Язык страницы", ar:"لغة الصفحة", fr:"Langue de la page", es:"Idioma de la página", de:"Seitensprache", pt:"Idioma da página", vi:"Ngôn ngữ trang", bn:"পৃষ্ঠার ভাষা" },
  easter:{ en:"This is NOT a translator!", zh:"这不是翻译器！", ja:"これは翻訳機ではありません！", ko:"이건 번역기가 아닙니다!", ru:"Это НЕ переводчик!", ar:"هذا ليس مترجمًا!", fr:"Ce n'est PAS un traducteur !", es:"¡Esto NO es un traductor!", de:"Das ist KEIN Übersetzer!", pt:"Isso NÃO é um tradutor!", vi:"Đây KHÔNG phải công cụ dịch!", bn:"এটি অনূদক নয়!" },
  warn:  {
    en: "V1.2 format uses \\uXXXX escapes. Certain character combinations may be intercepted by the game server. Use V2.x (~XXXX) for reliable delivery.",
    zh: "V1.2 格式使用 \\uXXXX 转义。某些字符组合可能被游戏服务器拦截。建议使用 V2.x (~XXXX) 以确保可靠发送。",
    ja: "V1.2形式は\\uXXXXエスケープを使用します。特定の文字の組み合わせがゲームサーバーにブロックされる場合があります。確実な送信にはV2.x（~XXXX）を使用してください。",
    ko: "V1.2 형식은 \\uXXXX 이스케이프를 사용합니다. 특정 문자 조합은 게임 서버에서 차단될 수 있습니다. 안정적인 전송을 위해 V2.x(~XXXX)를 사용하세요.",
    ru: "Формат V1.2 использует экранирование \\uXXXX. Некоторые комбинации символов могут быть заблокированы сервером. Используйте V2.x (~XXXX) для надёжной отправки.",
    ar: "يستخدم تنسيق V1.2 هروب \\uXXXX. قد يتم اعتراض بعض مجموعات الأحرف بواسطة خادم اللعبة. استخدم V2.x (~XXXX) للإرسال الموثوق.",
    fr: "Le format V1.2 utilise des séquences \\uXXXX. Certaines combinaisons de caractères peuvent être interceptées par le serveur. Utilisez V2.x (~XXXX) pour un envoi fiable.",
    es: "El formato V1.2 usa escapes \\uXXXX. Ciertas combinaciones de caracteres pueden ser interceptadas por el servidor. Use V2.x (~XXXX) para un envío confiable.",
    de: "V1.2 verwendet \\uXXXX-Escapes. Bestimmte Zeichenkombinationen können vom Server blockiert werden. Verwenden Sie V2.x (~XXXX) für zuverlässiges Senden.",
    pt: "O formato V1.2 usa escapes \\uXXXX. Certas combinações de caracteres podem ser interceptadas pelo servidor. Use V2.x (~XXXX) para envio confiável.",
    vi: "Định dạng V1.2 dùng ký tự thoát \\uXXXX. Một số tổ hợp ký tự có thể bị máy chủ trò chơi chặn. Hãy dùng V2.x (~XXXX) để gửi tin ổn định.",
    bn: "V1.2 ফরম্যাটে \\uXXXX এস্কেপ ব্যবহৃত হয়। কিছু অক্ষরের সংমিশ্রণ গেম সার্ভার ব্লক করতে পারে। নির্ভরযোগ্য পাঠানোর জন্য V2.x (~XXXX) ব্যবহার করুন।"
  },
  active:{ en:"Active", zh:"运行中", ja:"作動中", ko:"작동 중", ru:"Активно", ar:"نشط", fr:"Actif", es:"Activo", de:"Aktiv", pt:"Ativo", vi:"Đang chạy", bn:"সক্রিয়" },
  off:   { en:"Disabled", zh:"已禁用", ja:"無効", ko:"비활성화", ru:"Отключено", ar:"معطل", fr:"Désactivé", es:"Desactivado", de:"Deaktiviert", pt:"Desativado", vi:"Đã tắt", bn:"নিষ্ক্রিয়" },
  reset: { en:"Reset Chat Input & Copy", zh:"重置输入框并复制内容", ja:"入力欄をリセットしてコピー", ko:"입력창 초기화 및 복사", ru:"Сбросить поле и скопировать", ar:"إعادة تعيين ونسخ", fr:"Réinitialiser et copier", es:"Restablecer y copiar", de:"Zurücksetzen & kopieren", pt:"Resetar e copiar", vi:"Đặt lại ô nhập & sao chép", bn:"ইনপুট রিসেট ও কপি" },
  copy:  { en:"Copy", zh:"复制", ja:"コピー", ko:"복사", ru:"Копировать", ar:"نسخ", fr:"Copier", es:"Copiar", de:"Kopieren", pt:"Copiar", vi:"Sao chép", bn:"কপি" },
  done:  { en:"Copied!", zh:"已复制！", ja:"コピー完了！", ko:"복사됨!", ru:"Скопировано!", ar:"تم النسخ!", fr:"Copié !", es:"¡Copiado!", de:"Kopiert!", pt:"Copiado!", vi:"Đã sao chép!", bn:"কপি হয়েছে!" },
  by:    { en:"Made by L_Shy_P", zh:"L_Shy_P 制作", ja:"L_Shy_P 制作", ko:"L_Shy_P 제작", ru:"Создано L_Shy_P", ar:"صنع بواسطة L_Shy_P", fr:"Créé par L_Shy_P", es:"Hecho por L_Shy_P", de:"Von L_Shy_P", pt:"Feito por L_Shy_P", vi:"Thực hiện bởi L_Shy_P", bn:"L_Shy_P নির্মিত" },
  mir:   { en:"Mirror Site", zh:"镜像网站", ja:"ミラーサイト", ko:"미러 사이트", ru:"Зеркало", ar:"موقع المرآة", fr:"Site miroir", es:"Sitio espejo", de:"Spiegelseite", pt:"Site espelho", vi:"Trang gương", bn:"মিরর সাইট" },
  mirD:  { en:"Run extension on cdn. and beta. prefixed sites", zh:"在 cdn. 和 beta. 前缀的网站上运行扩展", ja:"cdn. と beta. プレフィックスのサイトで拡張機能を実行", ko:"cdn. 및 beta. 접두사 사이트에서 확장 프로그램 실행", ru:"Запускать на сайтах с префиксом cdn. и beta.", ar:"تشغيل الإضافة على المواقع ببادئة cdn. و beta.", fr:"Exécuter l'extension sur les sites préfixés cdn. et beta.", es:"Ejecutar extensión en sitios con prefijo cdn. y beta.", de:"Erweiterung auf cdn. und beta. präfixierten Sites ausführen", pt:"Executar extensão em sites com prefixo cdn. e beta.", vi:"Chạy tiện ích trên các trang có tiền tố cdn. và beta.", bn:"cdn. ও beta. উপসর্গের সাইটে এক্সটেনশন চালান" },
  mirRefresh:{ en:"Refresh mirror site to apply", zh:"刷新镜像网页以应用更改", ja:"ミラーサイトを更新して適用", ko:"미러 사이트 새로고침 후 적용", ru:"Обновите зеркало для применения", ar:"قم بتحديث موقع المرآة للتطبيق", fr:"Actualisez le site miroir pour appliquer", es:"Actualiza el sitio espejo para aplicar", de:"Spiegelseite neu laden zum Anwenden", pt:"Atualize o site espelho para aplicar", vi:"Tải lại trang gương để áp dụng", bn:"প্রয়োগের জন্য মিরর সাইট রিফ্রেশ করুন" },
  mirBtn:  { en:"Refresh", zh:"刷新", ja:"更新", ko:"새로고침", ru:"Обновить", ar:"تحديث", fr:"Actualiser", es:"Actualizar", de:"Aktualisieren", pt:"Atualizar", vi:"Tải lại", bn:"রিফ্রেশ" },
  verChk:{ en:"Checking for updates...", zh:"正在检查更新...", ja:"更新を確認中...", ko:"업데이트 확인 중...", ru:"Проверка обновлений...", ar:"جارٍ التحقق من التحديثات...", fr:"Vérification des mises à jour...", es:"Comprobando actualizaciones...", de:"Suche nach Updates...", pt:"Verificando atualizações...", vi:"Đang kiểm tra cập nhật...", bn:"আপডেট পরীক্ষা হচ্ছে..." },
  verOK: { en:"Up to date (v{0})", zh:"已是最新 (v{0})", ja:"最新です (v{0})", ko:"최신 버전 (v{0})", ru:"Актуально (v{0})", ar:"محدث (v{0})", fr:"À jour (v{0})", es:"Actualizado (v{0})", de:"Aktuell (v{0})", pt:"Atualizado (v{0})", vi:"Đã cập nhật (v{0})", bn:"আপ-টু-ডেট (v{0})" },
  verMaj:{ en:"v{0} available — major update!", zh:"v{0} 可用 — 大版本更新！", ja:"v{0} 利用可能 — メジャーアップデート！", ko:"v{0} 사용 가능 — 주요 업데이트!", ru:"v{0} доступно — крупное обновление!", ar:"v{0} متاح — تحديث رئيسي!", fr:"v{0} disponible — mise à jour majeure !", es:"v{0} disponible — ¡actualización mayor!", de:"v{0} verfügbar — großes Update!", pt:"v{0} disponível — grande atualização!", vi:"Có bản v{0} — cập nhật lớn!", bn:"v{0} উপলব্ধ — বড় আপডেট!" },
  verMin:{ en:"v{0} available — minor update", zh:"v{0} 可用 — 小版本更新", ja:"v{0} 利用可能 — マイナーアップデート", ko:"v{0} 사용 가능 — 사소한 업데이트", ru:"v{0} доступно — небольшое обновление", ar:"v{0} متاح — تحديث ثانوي", fr:"v{0} disponible — mise à jour mineure", es:"v{0} disponible — actualización menor", de:"v{0} verfügbar — kleines Update", pt:"v{0} disponível — pequena atualização", vi:"Có bản v{0} — cập nhật nhỏ", bn:"v{0} উপলব্ধ — ছোট আপডেট" },
  verErr:{ en:"Unable to check for updates", zh:"无法检查更新", ja:"更新を確認できません", ko:"업데이트를 확인할 수 없습니다", ru:"Не удалось проверить обновления", ar:"تعذر التحقق من التحديثات", fr:"Impossible de vérifier les mises à jour", es:"No se pudo verificar actualizaciones", de:"Update-Prüfung fehlgeschlagen", pt:"Não foi possível verificar atualizações", vi:"Không thể kiểm tra cập nhật", bn:"আপডেট পরীক্ষা করা যায়নি" },
  stable:{ en:"Stable", zh:"稳定版", ja:"安定版", ko:"안정판", ru:"Стабильная", ar:"مستقر", fr:"Stable", es:"Estable", de:"Stabil", pt:"Estável", vi:"Ổn định", bn:"স্থিতিশীল" },
  encSet:{ en:"Encoding Settings", zh:"编码设置", ja:"エンコード設定", ko:"인코딩 설정", ru:"Настройки кодирования", ar:"إعدادات الترميز", fr:"Paramètres d'encodage", es:"Ajustes de codificación", de:"Kodierungseinstellungen", pt:"Configurações de codificação", vi:"Cài đặt mã hóa", bn:"এনকোডিং সেটিংস" },
  back:  { en:"Back", zh:"返回", ja:"戻る", ko:"뒤로", ru:"Назад", ar:"رجوع", fr:"Retour", es:"Atrás", de:"Zurück", pt:"Voltar", vi:"Quay lại", bn:"ফিরে যান" },
  rev:   { en:"Reverse Chat Order", zh:"反向显示聊天记录", ja:"チャットを逆順表示", ko:"채팅 순서 반전", ru:"Обратный порядок чата", ar:"عكس ترتيب الدردشة", fr:"Inverser l'ordre du chat", es:"Invertir orden del chat", de:"Chat-Reihenfolge umkehren", pt:"Inverter ordem do chat", vi:"Đảo ngược thứ tự chat", bn:"চ্যাট ক্রম উল্টান" },
  revD:  { en:"Newest message at the bottom", zh:"最新消息显示在下方", ja:"最新メッセージを下に表示", ko:"최신 메시지를 아래에 표시", ru:"Новые сообщения внизу", ar:"أحدث رسالة في الأسفل", fr:"Message le plus récent en bas", es:"Mensaje más reciente abajo", de:"Neueste Nachricht unten", pt:"Mensagem mais recente embaixo", vi:"Tin mới nhất ở dưới", bn:"নতুন বার্তা নিচে" },
  cdir:  { en:"Read Direction Label", zh:"阅读方向标识", ja:"読み方向ラベル", ko:"읽기 방향 라벨", ru:"Метка направления чтения", ar:"علامة اتجاه القراءة", fr:"Libellé de direction de lecture", es:"Etiqueta de dirección de lectura", de:"Leserichtungs-Label", pt:"Rótulo de direção de leitura", vi:"Nhãn hướng đọc", bn:"পড়ার দিকের লেবেল" },
  cdirD: { en:"Mark the reading direction at the top of copied text, e.g. \"Read top to bottom\"", zh:"在复制出的文本最上方标注阅读方向，比如「从上往下阅读」", ja:"コピー本文の先頭に読み方向を表示（例：「上から下へ読む」）", ko:"복사한 텍스트 맨 위에 읽기 방향을 표시 (예: \"위에서 아래로 읽기\")", ru:"Помечать направление чтения в начале скопированного текста", ar:"وضع اتجاه القراءة أعلى النص المنسوخ", fr:"Indiquer la direction de lecture en tête du texte copié", es:"Marcar la dirección de lectura al inicio del texto copiado", de:"Leserichtung oben im kopierten Text anzeigen", pt:"Marcar a direção de leitura no topo do texto copiado", vi:"Ghi hướng đọc ở đầu văn bản đã sao chép", bn:"কপি করা টেক্সটের শীর্ষে পড়ার দিক দেখান" },
  encWarn:{ en:"Encoded messages are only readable by players with the legacy Chat Unblocker; normal players will see ~XXXX gibberish. Daily chat does not need encoding — the Decode switch handles incoming encoded text independently.", zh:"编码后的消息只有安装了旧版 Chat Unblocker 的玩家能读懂，普通玩家会看到 ~XXXX 乱码。日常聊天不需要开启编码；收到的编码文本由「解码消息」开关独立处理。", ja:"エンコードしたメッセージは旧 Chat Unblocker ユーザーだけが読めます。通常のプレイヤーには ~XXXX の文字化けが見えます。日常会話では不要で、受信側のデコードは独立したスイッチで行えます。", ko:"인코딩된 메시지는 구버전 Chat Unblocker 사용자만 읽을 수 있고, 일반 플레이어에게는 ~XXXX 깨진 문자로 보입니다. 일상 채팅에는 필요 없으며, 수신 디코딩은 별도 스위치로 처리됩니다.", ru:"Закодированные сообщения поймут только пользователи старого Chat Unblocker, остальные увидят ~XXXX. Для обычного чата кодирование не нужно — входящий текст декодируется отдельным переключателем.", ar:"لا يقرأ الرسائل المرمزة إلا مستخدمو Chat Unblocker القديم، وسيرى اللاعبون العاديون ~XXXX. لا حاجة للترميز في الدردشة اليومية؛ فك الترميز يعمل بمفتاح مستقل.", fr:"Les messages encodés ne sont lisibles que par les utilisateurs de l'ancien Chat Unblocker ; les autres verront ~XXXX. Le chat quotidien n'a pas besoin d'encodage : le décodage entrant a son propre interrupteur.", es:"Los mensajes codificados solo los entienden los usuarios del antiguo Chat Unblocker; los demás verán ~XXXX. El chat diario no necesita codificación: la decodificación entrante tiene su propio interruptor.", de:"Kodierte Nachrichten können nur Nutzer des alten Chat Unblocker lesen; andere sehen ~XXXX. Für den Alltag ist Kodierung unnötig — eingehender Text wird über einen eigenen Schalter dekodiert.", pt:"Mensagens codificadas só são legíveis por usuários do antigo Chat Unblocker; os demais verão ~XXXX. O chat diário não precisa de codificação — a decodificação de entrada tem um interruptor próprio.", vi:"Tin nhắn mã hóa chỉ người dùng Chat Unblocker cũ đọc được; người chơi thường sẽ thấy ~XXXX. Chat hằng ngày không cần mã hóa — việc giải mã đầu vào có công tắc riêng.", bn:"এনকোড করা বার্তা শুধু পুরোনো Chat Unblocker ব্যবহারকারীরা পড়তে পারেন; সাধারণ খেলোয়াড়রা ~XXXX দেখবে। দৈনন্দিন চ্যাটে এনকোডিং দরকার নেই — আগত বার্তা ডিকোড করার আলাদা সুইচ আছে।" },
  ack:   { en:"I understand", zh:"我已知晓", ja:"了解しました", ko:"확인했습니다", ru:"Понятно", ar:"فهمت", fr:"J'ai compris", es:"Entendido", de:"Verstanden", pt:"Entendi", vi:"Tôi đã hiểu", bn:"বুঝেছি" },
  dec:   { en:"Decode Messages", zh:"解码消息", ja:"メッセージをデコード", ko:"메시지 디코딩", ru:"Декодировать сообщения", ar:"فك ترميز الرسائل", fr:"Décoder les messages", es:"Decodificar mensajes", de:"Nachrichten dekodieren", pt:"Decodificar mensagens", vi:"Giải mã tin nhắn", bn:"বার্তা ডিকোড করুন" },
  decD:  { en:"Show ~XXXX / \\uXXXX escapes as readable text", zh:"把 ~XXXX / \\uXXXX 转义显示成可读文字", ja:"~XXXX / \\uXXXX を読める文字で表示", ko:"~XXXX / \\uXXXX 를 읽을 수 있는 문자로 표시", ru:"Показывать ~XXXX / \\uXXXX как читаемый текст", ar:"إظهار ~XXXX / \\uXXXX كنص مقروء", fr:"Afficher ~XXXX / \\uXXXX en texte lisible", es:"Mostrar ~XXXX / \\uXXXX como texto legible", de:"~XXXX / \\uXXXX als lesbaren Text anzeigen", pt:"Mostrar ~XXXX / \\uXXXX como texto legível", vi:"Hiển thị ~XXXX / \\uXXXX thành chữ đọc được", bn:"~XXXX / \\uXXXX को পাঠযোগ্য টেক্সট হিসেবে দেখান" },
  bar:   { en:"Always Show Toolbar", zh:"常驻工具栏", ja:"ツールバーを常時表示", ko:"툴바 항상 표시", ru:"Всегда показывать панель", ar:"إظهار شريط الأدوات دائمًا", fr:"Toujours afficher la barre", es:"Mostrar siempre la barra", de:"Symbolleiste immer anzeigen", pt:"Sempre mostrar a barra", vi:"Luôn hiện thanh công cụ", bn:"সর্বদা টুলবার দেখান" },
  barD:  { en:"Keep the multi-select toolbar visible", zh:"没有勾选时也显示多选工具栏", ja:"選択がない時もツールバーを表示", ko:"선택이 없어도 툴바를 표시", ru:"Показывать панель даже без выбора", ar:"إبقاء شريط التحديد مرئيًا دائمًا", fr:"Garder la barre de sélection visible", es:"Mantener visible la barra de selección", de:"Auswahlleiste dauerhaft sichtbar", pt:"Manter a barra de seleção visível", vi:"Giữ thanh chọn luôn hiển thị", bn:"নির্বাচন টুলবার সর্বদা দৃশ্যমান রাখুন" },

  cache: { en:"Message Cache", zh:"消息缓存", ja:"メッセージキャッシュ", ko:"메시지 캐시", ru:"Кэш сообщений", ar:"ذاكرة الرسائل المؤقتة", fr:"Cache des messages", es:"Caché de mensajes", de:"Nachrichten-Cache", pt:"Cache de mensagens", vi:"Bộ nhớ đệm tin nhắn", bn:"বার্তা ক্যাশ" },
  cacheD:{ en:"Save chat history locally and restore it after refresh", zh:"本地保存聊天记录，刷新后自动恢复", ja:"チャット履歴をローカル保存し、更新後に復元", ko:"채팅 기록을 로컬에 저장하고 새로고침 후 복원", ru:"Сохранять историю чата локально и восстанавливать после обновления", ar:"حفظ سجل الدردشة محليًا واستعادته بعد التحديث", fr:"Enregistrer l'historique localement et le restaurer après actualisation", es:"Guardar el historial localmente y restaurarlo al recargar", de:"Chatverlauf lokal speichern und nach Neuladen wiederherstellen", pt:"Salvar o histórico localmente e restaurar após atualizar", vi:"Lưu lịch sử chat cục bộ và khôi phục sau khi tải lại", bn:"চ্যাট ইতিহাস স্থানীয়ভাবে সংরক্ষণ করে রিফ্রেশের পর পুনরুদ্ধার করুন" },
  cacheSet:{ en:"Cache Settings", zh:"缓存设置", ja:"キャッシュ設定", ko:"캐시 설정", ru:"Настройки кэша", ar:"إعدادات الذاكرة المؤقتة", fr:"Paramètres du cache", es:"Ajustes de caché", de:"Cache-Einstellungen", pt:"Configurações do cache", vi:"Cài đặt bộ nhớ đệm", bn:"ক্যাশ সেটিংস" },
  chunk: { en:"Load Chunk Size", zh:"分块加载条数", ja:"読み込みチャンク数", ko:"로드 청크 크기", ru:"Размер порции загрузки", ar:"حجم الدفعة", fr:"Taille des blocs", es:"Tamaño de bloque", de:"Ladeblockgröße", pt:"Tamanho do bloco", vi:"Kích thước khối", bn:"চাংক সাইজ" },
  chunkD:{ en:"Messages loaded each time you scroll to the loaded edge (10-200)", zh:"滚动到已加载边缘时每次追加的消息条数（10-200）", ja:"読み込み済みの端までスクロールするたびに追加する件数（10-200）", ko:"로드된 가장자리로 스크롤할 때마다 추가할 메시지 수 (10-200)", ru:"Сколько сообщений подгружать при прокрутке к краю (10-200)", ar:"عدد الرسائل المضافة عند التمرير إلى الحافة (10-200)", fr:"Messages ajoutés en atteignant le bord chargé (10-200)", es:"Mensajes añadidos al llegar al borde cargado (10-200)", de:"Nachrichten pro Nachladen am geladenen Rand (10-200)", pt:"Mensagens adicionadas ao atingir a borda carregada (10-200)", vi:"Số tin nhắn tải thêm khi cuộn tới mép đã nạp (10-200)", bn:"লোড হওয়া প্রান্তে স্ক্রল করলে যতটি বার্তা যোগ হবে (10-200)" },
  keep:  { en:"Auto Clean (days)", zh:"自动清理（天）", ja:"自動整理（日）", ko:"자동 정리 (일)", ru:"Автоочистка (дней)", ar:"تنظيف تلقائي (أيام)", fr:"Nettoyage auto (jours)", es:"Limpieza automática (días)", de:"Auto-Reinigung (Tage)", pt:"Limpeza automática (dias)", vi:"Tự dọn dẹp (ngày)", bn:"স্বয়ংক্রিয় পরিষ্কার (দিন)" },
  keepD: { en:"Move entries older than N days to trash (0 = never)", zh:"把超过 N 天的缓存移入回收站（0 = 不自动清理）", ja:"N日より古い項目をゴミ箱へ移動（0 = 無効）", ko:"N일이 지난 항목을 휴지통으로 이동 (0 = 안 함)", ru:"Перемещать записи старше N дней в корзину (0 = никогда)", ar:"نقل المدخلات الأقدم من N يومًا إلى المهملات (0 = أبدًا)", fr:"Déplacer les entrées de plus de N jours vers la corbeille (0 = jamais)", es:"Mover entradas de más de N días a la papelera (0 = nunca)", de:"Einträge älter als N Tage in den Papierkorb verschieben (0 = nie)", pt:"Mover entradas com mais de N dias para a lixeira (0 = nunca)", vi:"Chuyển mục cũ hơn N ngày vào thùng rác (0 = không bao giờ)", bn:"N দিনের পুরোনো এন্ট্রি ট্র্যাশে সরান (0 = কখনও নয়)" },
  spaceMgr:{ en:"Storage", zh:"空间管理", ja:"ストレージ", ko:"저장 공간", ru:"Хранилище", ar:"المساحة", fr:"Stockage", es:"Almacenamiento", de:"Speicher", pt:"Armazenamento", vi:"Dung lượng", bn:"স্টোরেজ" },
  trash: { en:"Trash", zh:"回收站", ja:"ゴミ箱", ko:"휴지통", ru:"Корзина", ar:"المهملات", fr:"Corbeille", es:"Papelera", de:"Papierkorb", pt:"Lixeira", vi:"Thùng rác", bn:"ট্র্যাশ" },
  // 配置备份（2026-11-21 用户重构）：导出/导入的是**插件设置**的 JSON，不是聊天记录。
  // 缓存页上那两个按钮（备份为 TXT / 打开下载目录）已删除：
  // 扩展没有任何 API 能打开 chrome.storage 的实际存储目录，"打开缓存文件夹"技术上不成立；
  // 用户也明确表示 TXT 备份意义不明、且不该放在缓存设置里。
  backupTitle:{ en:"Data & Config Backup", zh:"数据与配置备份", ja:"設定・データバックアップ", ko:"설정 및 데이터 백업", ru:"Резервная копия", ar:"نسخ البيانات والإعدادات", fr:"Sauvegarde", es:"Copia de seguridad", de:"Datensicherung", pt:"Backup", vi:"Sao lưu dữ liệu", bn:"ডেটা ও কনফিগ ব্যাকআপ" },
  backupD:{ en:"Import or export settings and chat history", zh:"导入/导出扩展设置与聊天记录", ja:"設定やチャット履歴の読み込み・書き出し", ko:"설정 및 채팅 기록 가져오기/내보내기", ru:"Импорт и экспорт настроек и истории чата", ar:"استيراد وتصدير الإعدادات وسجل الدردشة", fr:"Importer ou exporter les réglages et l'historique", es:"Importar o exportar ajustes e historial", de:"Einstellungen und Chatverlauf sichern", pt:"Importar ou exportar configurações e histórico", vi:"Nhập/xuất cài đặt và lịch sử chat", bn:"সেটিংস ও চ্যাট ইতিহাস আমদানি/রপ্তানি" },
  backupHint:{ en:"Config backup saves settings only; Full backup saves settings + chat history + drafts. Tip: renaming an unpacked extension folder creates a new browser ID — export a Full backup before moving or removing the folder.", zh:"「配置备份」仅含设置；「完整备份」含设置 + 全部聊天记录与草稿。提示：更改解压文件夹名称并重新导入会生成新扩展 ID 导致原数据无法读取，改名或移除前请先导出完整备份。", ja:"設定バックアップは設定のみ、完全バックアップは設定＋履歴・下書きを保存します。未パッケージ拡張のフォルダ名変更前に完全バックアップを保存してください。", ko:"설정 백업은 설정만, 전체 백업은 설정+채팅 기록+초안을 저장합니다. 압축 해제 폴더 이름을 바꾸기 전에 전체 백업을 내보내세요.", ru:"Копия настроек сохраняет только параметры; полная копия включает историю и черновики. Экспортируйте полную копию перед переименованием папки расширения.", ar:"نسخة الإعدادات تحفظ الإعدادات فقط؛ النسخة الكاملة تشمل الإعدادات وسجل الدردشة. صدّر نسخة كاملة قبل إعادة تسمية مجلد الإضافة.", fr:"La sauvegarde complète inclut réglages, historique et brouillons. Exportez une sauvegarde complète avant de renommer le dossier de l'extension.", es:"La copia completa incluye ajustes, historial y borradores. Exporta una copia completa antes de renombrar la carpeta de la extensión.", de:"Das Voll-Backup enthält Einstellungen, Chatverlauf und Entwürfe. Vor dem Umbenennen des Erweiterungsordners bitte sichern.", pt:"O backup completo inclui configurações, histórico e rascunhos. Exporte um backup completo antes de renomear a pasta da extensão.", vi:"Sao lưu đầy đủ gồm cài đặt, lịch sử chat và bản nháp. Hãy sao lưu đầy đủ trước khi đổi tên thư mục tiện ích.", bn:"সম্পূর্ণ ব্যাকআপে সেটিংস, চ্যাট ইতিহাস ও খসড়া থাকে। এক্সটেনশন ফোল্ডারের নাম বদলানোর আগে সম্পূর্ণ ব্যাকআপ নিন।" },
  cfgExport:{ en:"Export Config", zh:"导出配置", ja:"設定を書き出す", ko:"설정 내보내기", ru:"Экспорт настроек", ar:"تصدير الإعدادات", fr:"Exporter les réglages", es:"Exportar ajustes", de:"Einstellungen exportieren", pt:"Exportar configurações", vi:"Xuất cấu hình", bn:"কনফিগ রপ্তানি" },
  cfgImport:{ en:"Import Config", zh:"导入配置", ja:"設定を読み込む", ko:"설정 가져오기", ru:"Импорт настроек", ar:"استيراد الإعدادات", fr:"Importer les réglages", es:"Importar ajustes", de:"Einstellungen importieren", pt:"Importar configurações", vi:"Nhập cấu hình", bn:"কনফিগ আমদানি" },
  fullExport:{ en:"Full Export", zh:"导出完整备份", ja:"完全エクスポート", ko:"전체 내보내기", ru:"Полный экспорт", ar:"تصدير الكل", fr:"Export complet", es:"Exportar todo", de:"Voll-Export", pt:"Exportar tudo", vi:"Xuất đầy đủ", bn:"পূর্ণ রপ্তানি" },
  fullImport:{ en:"Full Import", zh:"导入完整备份", ja:"完全インポート", ko:"전체 가져오기", ru:"Полный импорт", ar:"استيراد الكل", fr:"Import complet", es:"Importar todo", de:"Voll-Import", pt:"Importar tudo", vi:"Nhập đầy đủ", bn:"পূর্ণ আমদানি" },
  uiTheme:{ en:"UI Style", zh:"界面风格", ja:"UIスタイル", ko:"UI 스타일", ru:"Стиль интерфейса", ar:"نمط الواجهة", fr:"Style d'interface", es:"Estilo de interfaz", de:"UI-Stil", pt:"Estilo da interface", vi:"Kiểu giao diện", bn:"UI স্টাইল" },
  uiThemeD:{ en:"Unify popup & in-page buttons", zh:"统一弹窗与页面内按钮视觉风格", ja:"ポップアップと画面内ボタンを統一", ko:"팝업과 페이지 내 버튼 스타일 통일", ru:"Единый стиль окна и кнопок", ar:"توحيد مظهر النافذة وأزرار الصفحة", fr:"Unifier popup et boutons en jeu", es:"Unificar panel y botones en página", de:"Popup & Seiten-Buttons angleichen", pt:"Unificar painel e botões na página", vi:"Đồng bộ popup và nút trên trang", bn:"পপআপ ও পেজ বাটন একীভূত করুন" },
  themeDark:{ en:"Dark", zh:"深色", ja:"ダーク", ko:"다크", ru:"Тёмная", ar:"داكن", fr:"Sombre", es:"Oscuro", de:"Dunkel", pt:"Escuro", vi:"Tối", bn:"ডার্ক" },
  themeLight:{ en:"Light", zh:"浅色", ja:"ライト", ko:"라이트", ru:"Светлая", ar:"فاتح", fr:"Clair", es:"Claro", de:"Hell", pt:"Claro", vi:"Sáng", bn:"লাইট" },
  cfgExported:{ en:"Config exported", zh:"配置已导出", ja:"設定を書き出しました", ko:"설정을 내보냈습니다", ru:"Настройки экспортированы", ar:"تم تصدير الإعدادات", fr:"Réglages exportés", es:"Ajustes exportados", de:"Einstellungen exportiert", pt:"Configurações exportadas", vi:"Đã xuất cấu hình", bn:"কনফিগ রপ্তানি হয়েছে" },
  fullExported:{ en:"Full backup exported ({0} msgs)", zh:"完整备份已导出（{0} 条消息）", ja:"完全バックアップを書き出しました（{0}件）", ko:"전체 백업을 내보냈습니다 ({0}개 메시지)", ru:"Полная копия экспортирована ({0} сообщ.)", ar:"تم تصدير النسخة الكاملة ({0} رسالة)", fr:"Sauvegarde complète exportée ({0} msgs)", es:"Copia completa exportada ({0} msgs)", de:"Voll-Backup exportiert ({0} Nachr.)", pt:"Backup completo exportado ({0} msgs)", vi:"Đã xuất sao lưu đầy đủ ({0} tin)", bn:"সম্পূর্ণ ব্যাকআপ রপ্তানি হয়েছে ({0} বার্তা)" },
  cfgImportOk:{ en:"Config imported — reload the game page to apply", zh:"配置已导入，刷新游戏页面后生效", ja:"設定を読み込みました。ゲームページを再読み込みしてください", ko:"설정을 가져왔습니다. 게임 페이지를 새로고침하세요", ru:"Настройки импортированы — перезагрузите страницу игры", ar:"تم استيراد الإعدادات — حدّث صفحة اللعبة", fr:"Réglages importés — rechargez la page du jeu", es:"Ajustes importados: recarga la página del juego", de:"Einstellungen importiert — Spielseite neu laden", pt:"Configurações importadas — recarregue a página do jogo", vi:"Đã nhập cấu hình — tải lại trang game để áp dụng", bn:"কনফিগ আমদানি হয়েছে — গেম পেজ রিফ্রেশ করুন" },
  fullImportOk:{ en:"Full backup restored — reload the game page to apply", zh:"完整备份已恢复，刷新游戏页面后生效", ja:"完全バックアップを復元しました。ゲームページを再読み込みしてください", ko:"전체 백업이 복원되었습니다. 게임 페이지를 새로고침하세요", ru:"Полная копия восстановлена — перезагрузите страницу игры", ar:"تمت استعادة النسخة الكاملة — حدّث صفحة اللعبة", fr:"Sauvegarde complète restaurée — rechargez la page", es:"Copia completa restaurada: recarga la página", de:"Voll-Backup wiederhergestellt — Spielseite neu laden", pt:"Backup completo restaurado — recarregue a página", vi:"Đã khôi phục sao lưu đầy đủ — tải lại trang game để áp dụng", bn:"সম্পূর্ণ ব্যাকআপ পুনরুদ্ধার হয়েছে — গেম পেজ রিফ্রেশ করুন" },
  backupDrop:{ en:"Drop a .json backup file here (or click buttons above)", zh:"将 .json 备份文件拖到此处导入（或点击上方按钮）", ja:".json バックアップファイルをここにドロップ", ko:".json 백업 파일을 여기에 끌어다 놓으세요", ru:"Перетащите .json файл резервной копии сюда", ar:"اسحب ملف النسخة الاحتياطية .json هنا", fr:"Déposez un fichier de sauvegarde .json ici", es:"Arrastra un archivo de respaldo .json aquí", de:".json-Sicherungsdatei hier ablegen", pt:"Arraste um arquivo de backup .json aqui", vi:"Kéo thả tệp sao lưu .json vào đây", bn:"এখানে .json ব্যাকআপ ফাইল ড্রপ করুন" },
  backupWinHint:{ en:"Ready to import — click the highlighted button above or drop your .json file below.", zh:"已就绪 — 点击上方高亮按钮选择 .json 文件，或直接拖到下方区域导入。", ja:"準備完了 — 上のボタンをクリックするか、下の枠に .json をドロップしてください。", ko:"가져오기 준비됨 — 위 강조 버튼을 클릭하거나 아래에 .json 파일을 놓으세요.", ru:"Готово к импорту — нажмите выделенную кнопку выше или перетащите .json ниже.", ar:"جاهز للاستيراد — انقر الزر المميز أعلاه أو اسحب ملف .json للأسفل.", fr:"Prêt à importer — cliquez sur le bouton ci-dessus ou déposez votre fichier .json.", es:"Listo para importar — pulsa el botón resaltado o suelta tu archivo .json abajo.", de:"Bereit zum Import — klicke oben auf den Button oder lege die .json-Datei ab.", pt:"Pronto para importar — clique no botão destacado ou solte o arquivo .json abaixo.", vi:"Sẵn sàng nhập — bấm nút nổi bật phía trên hoặc kéo thả tệp .json vào bên dưới.", bn:"আমদানির জন্য প্রস্তুত — উপরের বাটনে ক্লিক করুন বা নিচে .json ফাইল ড্রপ করুন।" },
  cfgImportBad:{ en:"Not a valid backup file", zh:"不是有效的备份文件", ja:"有効なバックアップファイルではありません", ko:"유효한 백업 파일이 아닙니다", ru:"Недопустимый файл резервной копии", ar:"ملف نسخ احتياطي غير صالح", fr:"Fichier de sauvegarde invalide", es:"Archivo de respaldo no válido", de:"Ungültige Sicherungsdatei", pt:"Arquivo de backup inválido", vi:"Tệp sao lưu không hợp lệ", bn:"বৈধ ব্যাকআপ ফাইল নয়" },
  cacheWarn:{ en:"Cache is OFF: chat history will not be restored after refresh. Existing cached data is kept and can be managed in Cache Settings.", zh:"已关闭缓存：刷新页面后聊天记录将不再恢复。已缓存的数据仍会保留，可在「缓存设置」中管理。", ja:"キャッシュOFF：更新後にチャット履歴は復元されません。既存のキャッシュは保持され、キャッシュ設定で管理できます。", ko:"캐시 꺼짐: 새로고침 후 채팅 기록이 복원되지 않습니다. 기존 캐시는 유지되며 캐시 설정에서 관리할 수 있습니다.", ru:"Кэш выключен: история чата не восстановится после обновления. Существующие данные сохраняются и доступны в настройках кэша.", ar:"الذاكرة المؤقتة مغلقة: لن يُستعاد سجل الدردشة بعد التحديث. تبقى البيانات المخزنة ويمكن إدارتها في إعدادات الذاكرة.", fr:"Cache désactivé : l'historique ne sera pas restauré après actualisation. Les données existantes sont conservées et gérables dans les paramètres du cache.", es:"Caché desactivada: el historial no se restaurará al recargar. Los datos existentes se conservan y se gestionan en Ajustes de caché.", de:"Cache AUS: Der Chatverlauf wird nach dem Neuladen nicht wiederhergestellt. Vorhandene Daten bleiben erhalten und sind in den Cache-Einstellungen verwaltbar.", pt:"Cache desativado: o histórico não será restaurado após atualizar. Os dados existentes são mantidos e gerenciáveis nas configurações do cache.", vi:"Bộ nhớ đệm TẮT: lịch sử chat sẽ không được khôi phục sau khi tải lại. Dữ liệu đã lưu vẫn được giữ và có thể quản lý trong Cài đặt bộ nhớ đệm.", bn:"ক্যাশ বন্ধ: রিফ্রেশের পর চ্যাট ইতিহাস পুনরুদ্ধার হবে না। বিদ্যমান ক্যাশ সংরক্ষিত থাকবে এবং ক্যাশ সেটিংসে ব্যবস্থাপনা করা যাবে।" },
  storage:{ en:"Storage used", zh:"已用空间", ja:"使用容量", ko:"사용 용량", ru:"Занято", ar:"المساحة المستخدمة", fr:"Espace utilisé", es:"Espacio usado", de:"Belegter Speicher", pt:"Espaço usado", vi:"Dung lượng đã dùng", bn:"ব্যবহৃত স্টোরেজ" },
  statLine:{ en:"{0} · {1} msgs · {2}d", zh:"{0} · {1} 条消息 · {2} 天", ja:"{0} · {1}件 · {2}日", ko:"{0} · {1}개 · {2}일", ru:"{0} · {1} сообщ. · {2} дн.", ar:"{0} · {1} رسالة · {2} يوم", fr:"{0} · {1} msgs · {2} j", es:"{0} · {1} msgs · {2} d", de:"{0} · {1} Nachr. · {2} T", pt:"{0} · {1} msgs · {2} d", vi:"{0} · {1} tin · {2} ngày", bn:"{0} · {1} বার্তা · {2} দিন" },
  noData:{ en:"No cached messages yet", zh:"暂无缓存消息", ja:"キャッシュはまだありません", ko:"저장된 메시지가 없습니다", ru:"Кэш пока пуст", ar:"لا توجد رسائل مخزنة", fr:"Aucun message en cache", es:"Aún no hay mensajes en caché", de:"Noch keine Nachrichten im Cache", pt:"Nenhuma mensagem em cache", vi:"Chưa có tin nhắn trong bộ nhớ đệm", bn:"এখনও কোনো ক্যাশ বার্তা নেই" },
  trashEmpty:{ en:"Trash is empty", zh:"回收站是空的", ja:"ゴミ箱は空です", ko:"휴지통이 비어 있습니다", ru:"Корзина пуста", ar:"المهملات فارغة", fr:"La corbeille est vide", es:"La papelera está vacía", de:"Der Papierkorb ist leer", pt:"A lixeira está vazia", vi:"Thùng rác trống", bn:"ট্র্যাশ খালি" },
  restore:{ en:"Restore", zh:"恢复", ja:"復元", ko:"복원", ru:"Восстановить", ar:"استعادة", fr:"Restaurer", es:"Restaurar", de:"Wiederherstellen", pt:"Restaurar", vi:"Khôi phục", bn:"পুনরুদ্ধার" },
  purge: { en:"Delete", zh:"彻底删除", ja:"完全削除", ko:"완전 삭제", ru:"Удалить", ar:"حذف", fr:"Supprimer", es:"Eliminar", de:"Löschen", pt:"Excluir", vi:"Xóa", bn:"মুছুন" },
  emptyTrashBtn:{ en:"Empty Trash", zh:"清空回收站", ja:"ゴミ箱を空にする", ko:"휴지통 비우기", ru:"Очистить корзину", ar:"إفراغ المهملات", fr:"Vider la corbeille", es:"Vaciar papelera", de:"Papierkorb leeren", pt:"Esvaziar lixeira", vi:"Làm trống thùng rác", bn:"ট্র্যাশ খালি করুন" },
  exportDay:{ en:"Export", zh:"导出", ja:"書き出し", ko:"내보내기", ru:"Экспорт", ar:"تصدير", fr:"Exporter", es:"Exportar", de:"Exportieren", pt:"Exportar", vi:"Xuất", bn:"রপ্তানি" },
  moveTrash:{ en:"Move to Trash", zh:"移入回收站", ja:"ゴミ箱へ", ko:"휴지통으로", ru:"В корзину", ar:"إلى المهملات", fr:"Vers la corbeille", es:"A la papelera", de:"In den Papierkorb", pt:"Para a lixeira", vi:"Vào thùng rác", bn:"ট্র্যাশে সরান" },
  dayCount:{ en:"{0} msgs", zh:"{0} 条消息", ja:"{0}件", ko:"{0}개", ru:"{0} сообщ.", ar:"{0} رسالة", fr:"{0} msgs", es:"{0} msgs", de:"{0} Nachr.", pt:"{0} msgs", vi:"{0} tin", bn:"{0} টি বার্তা" },
  clearAll:{ en:"Clear All Cache", zh:"清空全部缓存", ja:"キャッシュを全消去", ko:"모든 캐시 지우기", ru:"Очистить весь кэш", ar:"مسح كل الذاكرة", fr:"Vider tout le cache", es:"Borrar toda la caché", de:"Gesamten Cache leeren", pt:"Limpar todo o cache", vi:"Xóa toàn bộ bộ nhớ đệm", bn:"সব ক্যাশ মুছুন" },
  searchPh:{ en:"Filter messages...", zh:"筛选消息…", ja:"メッセージを絞り込む…", ko:"메시지 필터…", ru:"Фильтр сообщений…", ar:"تصفية الرسائل…", fr:"Filtrer les messages…", es:"Filtrar mensajes…", de:"Nachrichten filtern…", pt:"Filtrar mensagens…", vi:"Lọc tin nhắn…", bn:"বার্তা ফিল্টার…" },
  back:  { en:"Back", zh:"返回", ja:"戻る", ko:"뒤로", ru:"Назад", ar:"رجوع", fr:"Retour", es:"Atrás", de:"Zurück", pt:"Voltar", vi:"Quay lại", bn:"ফিরে যান" },
  confirmClear:{ en:"Move every cached day to Trash?", zh:"确定把所有缓存移到回收站？", ja:"すべてのキャッシュをゴミ箱へ移動しますか？", ko:"모든 캐시를 휴지통으로 옮길까요?", ru:"Переместить все дни кэша в корзину?", ar:"نقل كل الأيام المخزنة إلى المهملات؟", fr:"Déplacer tous les jours en cache vers la corbeille ?", es:"¿Mover todos los días en caché a la papelera?", de:"Alle Cache-Tage in den Papierkorb verschieben?", pt:"Mover todos os dias em cache para a lixeira?", vi:"Chuyển tất cả ngày đã lưu vào thùng rác?", bn:"সব ক্যাশ করা দিন ট্র্যাশে সরাবেন?" },
  saveHint:{ en:"Hook chat messages while you play; scroll up to load older chunks.", zh:"聊天时自动记录；向上滚动到边缘会自动加载更早的分块。", ja:"チャット中に自動記録。上へスクロールすると古いブロックを読み込みます。", ko:"채팅 중 자동 기록되며, 위로 스크롤하면 이전 블록을 불러옵니다.", ru:"Сообщения записываются автоматически; прокрутите вверх, чтобы подгрузить старые.", ar:"تُسجَّل الرسائل تلقائيًا؛ مرّر لأعلى لتحميل الأجزاء الأقدم.", fr:"Les messages sont enregistrés automatiquement ; remontez pour charger les blocs plus anciens.", es:"Los mensajes se guardan automáticamente; desplázate arriba para cargar bloques anteriores.", de:"Nachrichten werden automatisch erfasst; nach oben scrollen lädt ältere Blöcke.", pt:"As mensagens são salvas automaticamente; role para cima para carregar blocos antigos.", vi:"Tin nhắn được ghi tự động; cuộn lên để tải các khối cũ hơn.", bn:"বার্তাগুলি স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়; উপরে স্ক্রল করলে পুরোনো ব্লক লোড হয়।" }
};

function t(key, lang) { var e = T[key]; return e ? (e[lang] || e["en"]) : key; }

var tglOn   = document.getElementById("tglOn");
var tglSig  = document.getElementById("tglSig");
var tglVer  = document.getElementById("tglVer");
var tglMir  = document.getElementById("tglMir");
var fmtDD   = document.getElementById("fmtDD");
var fmtBtn  = document.getElementById("fmtBtn");
var fmtMenu = document.getElementById("fmtMenu");
var fmtText = document.getElementById("fmtText");
var langDD   = document.getElementById("langDD");
var langBtn  = document.getElementById("langBtn");
var langWheel = document.getElementById("langWheel");
var langItemsEl = document.getElementById("langItems");
var langText = document.getElementById("langText");
var fmtVal  = "v2";   // 模拟 fmtSel.value
var langVal = "en";   // 模拟 langSel.value
var linkInp = document.getElementById("linkInput");
var copyBtn = document.getElementById("copyBtn");
var resetBtn= document.getElementById("resetBtn");
var warnBox = document.getElementById("warnBox");
var warnText= document.getElementById("warnText");
var pages    = document.getElementById("pages");
var pageMain = document.getElementById("pageMain");
var pageEnc  = document.getElementById("pageEnc");
var settingEnc = document.getElementById("settingEnc");
var backBtn  = document.getElementById("backBtn");
var tglRev   = document.getElementById("tglRev");
var tglCdir  = document.getElementById("tglCdir");
var tglDec   = document.getElementById("tglDec");
var tglBar   = document.getElementById("tglBar");
var tglCache = document.getElementById("tglCache");
var tglCache2 = document.getElementById("tglCache2");
var settingCache = document.getElementById("settingCache");
var settingBackup = document.getElementById("settingBackup");
var backupTitle = document.getElementById("backupTitle");
var backupHint = document.getElementById("backupHint");
var backupDrop = document.getElementById("backupDrop");
var URL_PARAMS = new URLSearchParams(location.search);
var IS_TAB_VIEW = URL_PARAMS.has("tab");
var IS_WIN_VIEW = URL_PARAMS.get("win") === "1";
var IMPORT_MODE = URL_PARAMS.get("mode") || "";
if (IS_TAB_VIEW) document.body.classList.add(IS_WIN_VIEW ? "is-win" : "is-tab");
var cfgExportBtn = document.getElementById("cfgExportBtn");
var cfgImportBtn = document.getElementById("cfgImportBtn");
var cfgFile = document.getElementById("cfgFile");
var fullExportBtn = document.getElementById("fullExportBtn");
var fullImportBtn = document.getElementById("fullImportBtn");
var fullFile = document.getElementById("fullFile");
var warnCacheBox = document.getElementById("warnCacheBox");
var warnCacheText = document.getElementById("warnCacheText");
var cacheAckBtn = document.getElementById("cacheAckBtn");
var cacheChunkInp = document.getElementById("cacheChunk");
var cacheKeepInp = document.getElementById("cacheKeep");
var cacheSummary = document.getElementById("cacheSummary");
var cacheYearsTitle = document.getElementById("cacheYearsTitle");
var cacheYearsSummary = document.getElementById("cacheYearsSummary");
var cacheYearsList = document.getElementById("cacheYearsList");
var cacheMonthsTitle = document.getElementById("cacheMonthsTitle");
var cacheMonthsList = document.getElementById("cacheMonthsList");
var cacheDaysTitle = document.getElementById("cacheDaysTitle");
var cacheDaysList = document.getElementById("cacheDaysList");
var cacheDayTitle = document.getElementById("cacheDayTitle");
var cacheDayMsgs = document.getElementById("cacheDayMsgs");
var cacheDayTrashBtn = document.getElementById("cacheDayTrash");
var cacheDayExportBtn = document.getElementById("cacheDayExport");
var cacheMgrBtn = document.getElementById("cacheMgrBtn");
var cacheTrashBtn = document.getElementById("cacheTrashBtn");
var cacheClearAllBtn = document.getElementById("cacheClearAll");
var trashTitle = document.getElementById("trashTitle");
var trashClearBtn = document.getElementById("trashClear");
var trashList = document.getElementById("trashList");
var pageTrack = document.getElementById("pageTrack");
var warnEncBox  = document.getElementById("warnEncBox");
var warnEncText = document.getElementById("warnEncText");
var encAckBtn   = document.getElementById("encAckBtn");
var encWarnAcked = false;   // 本次弹窗会话内是否已确认编码警告
var mirToastText = document.getElementById("mirToastText");
var mirToastBtn  = document.getElementById("mirToastBtn");
var mirRow = document.getElementById("mirRow");
// 版本标签元素声明提前：catch 兜底分支（无 chrome.storage 的静态预览环境）会同步调用
// checkVersion() → setVer()，若声明留在文件末尾，var 提升后仍是 undefined → TypeError
// 会中断整个脚本（轮盘初始化/按钮监听全部失效）
var verDot   = document.getElementById("verDot");
var verLabel = document.getElementById("verLabel");
var themePills = document.getElementById("themePills");
var themeDarkBtn = document.getElementById("themeDarkBtn");
var themeLightBtn = document.getElementById("themeLightBtn");
var LOCAL_VER = chrome.runtime?.getManifest?.().version || "4.2.0";
var MANIFEST_URL = "https://raw.githubusercontent.com/L-Shy-P/TankTrouble-Better-Chat/master/manifest.json";

var lang = "en";
var uiThemeVal = "light";

function applyUiTheme(val) {
  uiThemeVal = val === "dark" ? "dark" : "light";
  document.documentElement.dataset.ttTheme = uiThemeVal;
  if (themeDarkBtn) themeDarkBtn.classList.toggle("active", uiThemeVal === "dark");
  if (themeLightBtn) themeLightBtn.classList.toggle("active", uiThemeVal === "light");
}

function getURL() { return BASE; }

function localize(l) {
  lang = l;
  document.getElementById("lblOn").textContent  = t("on", l);
  document.getElementById("dOn").textContent    = t("onD", l);
  document.getElementById("lblSig").textContent = t("sig", l);
  document.getElementById("dSig").textContent   = t("sigD", l);
  document.getElementById("lblVer").textContent = t("ver", l);
  document.getElementById("dVer").textContent   = t("verD", l);
  document.getElementById("lblFmt").textContent = t("fmt", l);
  document.getElementById("dFmt").textContent   = t("fmtD", l);
  document.getElementById("lblMir").textContent = t("mir", l);
  document.getElementById("dMir").textContent   = t("mirD", l);
  if (mirRow.style.display === "flex") { mirToastText.textContent = t("mirRefresh", l); mirToastBtn.textContent = t("mirBtn", l); }
  document.getElementById("lblLang").textContent = t("lang", l);
  document.getElementById("lblDec").textContent  = t("dec", l);
  document.getElementById("dDec").textContent    = t("decD", l);
  document.getElementById("lblRev").textContent  = t("rev", l);
  document.getElementById("dRev").textContent    = t("revD", l);
  document.getElementById("lblCdir").textContent = t("cdir", l);
  document.getElementById("dCdir").textContent   = t("cdirD", l);
  document.getElementById("lblBar").textContent  = t("bar", l);
  document.getElementById("dBar").textContent    = t("barD", l);
  document.getElementById("lblCache").textContent = t("cache", l);
  document.getElementById("dCache").textContent   = t("cacheD", l);
  document.getElementById("lblBackup").textContent = t("backupTitle", l);
  document.getElementById("dBackup").textContent   = t("backupD", l);
  document.getElementById("lblCache2").textContent = t("cache", l);
  document.getElementById("dCache2").textContent   = t("cacheD", l);
  document.getElementById("lblChunk").textContent = t("chunk", l);
  document.getElementById("dChunk").textContent   = t("chunkD", l);
  document.getElementById("lblKeep").textContent  = t("keep", l);
  document.getElementById("dKeep").textContent    = t("keepD", l);
  warnCacheText.textContent = t("cacheWarn", l);
  document.getElementById("cacheAckBtn").textContent = t("ack", l);
  cacheMgrBtn.textContent = t("spaceMgr", l);
  cacheTrashBtn.textContent = t("trash", l);
  if (backupTitle) backupTitle.textContent = t("backupTitle", l);
  if (backupHint) { backupHint.classList.remove("is-ok", "is-err"); backupHint.textContent = (IS_TAB_VIEW && URL_PARAMS.get("tab") === "backup") ? t("backupWinHint", l) : t("backupHint", l); }
  if (backupDrop) backupDrop.textContent = t("backupDrop", l);
  function setBtnLabel(btn, text) {
    if (!btn) return;
    var span = btn.querySelector(".btn-label");
    if (span) span.textContent = text;
    else btn.textContent = text;
  }
  setBtnLabel(cfgExportBtn, t("cfgExport", l));
  setBtnLabel(cfgImportBtn, t("cfgImport", l));
  setBtnLabel(fullExportBtn, t("fullExport", l));
  setBtnLabel(fullImportBtn, t("fullImport", l));
  var lblTheme = document.getElementById("lblTheme");
  var dTheme = document.getElementById("dTheme");
  if (lblTheme) lblTheme.textContent = t("uiTheme", l);
  if (dTheme) dTheme.textContent = t("uiThemeD", l);
  if (themeDarkBtn) themeDarkBtn.textContent = t("themeDark", l);
  if (themeLightBtn) themeLightBtn.textContent = t("themeLight", l);
  cacheClearAllBtn.textContent = _cacheClearArmed ? t("confirmClear", l) : t("clearAll", l);
  cacheDayTrashBtn.textContent = t("moveTrash", l);
  cacheDayExportBtn.textContent = t("exportDay", l);
  trashClearBtn.textContent = t("emptyTrashBtn", l);
  cacheYearsTitle.textContent = t("spaceMgr", l);
  trashTitle.textContent = t("trash", l);
  var backTexts = document.querySelectorAll(".back-text");
  for (var bi = 0; bi < backTexts.length; bi++) {
    if (backTexts[bi].id !== "backText") backTexts[bi].textContent = t("back", l);
  }
  warnEncText.textContent = t("encWarn", l);
  encAckBtn.textContent   = t("ack", l);
  document.getElementById("backText").textContent = t("encSet", l);
  settingEnc.title       = t("encSet", l);
  warnText.textContent = t("warn", l);
  resetBtn.textContent = t("reset", l);
  copyBtn.textContent  = t("copy", l);
  linkInp.value = getURL();
  document.getElementById("footerText").textContent = t("by", l);
  document.getElementById("verLabel").innerHTML = '<span class="ver-dot-inline ' + (verDot ? verDot.className.replace("ver-dot-inline ", "") : "ok") + '" id="verDot"></span> v' + LOCAL_VER + ' — ' + t("stable", l);
  verDot = document.getElementById("verDot");
  updateWarning();
}

var sigWarnShown = false;

function updateWarning() {
  var sigWrap = tglSig.closest(".toggle");
  if (fmtVal === "v1") {
    warnBox.style.display = "flex";
    requestAnimationFrame(function () {
      warnBox.style.maxHeight = "80px";
      warnBox.style.opacity = "1";
      warnBox.style.padding = "8px 10px";
      warnBox.style.margin = "8px 0";
      schedulePagesHeight();
    });
  } else {
    warnBox.style.maxHeight = "0";
    warnBox.style.opacity = "0";
    warnBox.style.padding = "0 10px";
    warnBox.style.margin = "0";
    setTimeout(function () { if (warnBox.style.display !== "none") warnBox.style.display = "none"; }, 300);
    sigWrap.classList.remove("locked");
    sigWrap.classList.remove("shake");
    sigWrap.classList.remove("off-red");
    hideSigV1Warn();
    sigWarnShown = false;
    schedulePagesHeight();
  }
}

function showSigV1Warn() {
  var old = document.querySelector(".tt-sig-v1-warn");
  if (old) old.remove();
  var el = document.createElement("div");
  el.className = "tt-sig-v1-warn";
  el.textContent = t("sigV1Warn", lang);
  var setting = tglSig.closest(".setting");
  setting.parentNode.insertBefore(el, setting.nextSibling);
  requestAnimationFrame(function () {
    el.style.maxHeight = "100px";
    el.style.opacity = "1";
    el.style.padding = "8px 10px";
    el.style.margin = "6px 0 0";
  });
}

function hideSigV1Warn() {
  var el = document.querySelector(".tt-sig-v1-warn");
  if (!el) return;
  el.style.maxHeight = "0";
  el.style.opacity = "0";
  el.style.padding = "0 10px";
  el.style.margin = "0";
  setTimeout(function () { if (el.parentNode) el.remove(); }, 300);
}

function save(k, v) {
  var o = {}; o[k] = v;
  chrome.storage.local.set(o, function () {
    if (chrome.runtime.lastError) {
      console.error("[popup] save err:", chrome.runtime.lastError);
      showSaveFail();
    } else console.log("[popup] saved " + k + "=" + v);
  });
}

// 设置写不进去时（磁盘满 / profile 写失败）必须让人看见：否则开关"点了没反应"、
// 重开 popup 又跳回旧值，会被当成功能坏了。2026-11-18 实测 C 盘 0 可用块时就是这个症状。
var _saveFailTimer = null;
function showSaveFail() {
  var f = document.getElementById("footerText");
  if (!f || f.dataset.fail) return;
  f.dataset.fail = "1";
  f.dataset.orig = f.textContent;
  f.textContent = "⚠ 设置保存失败（磁盘空间不足？）";
  f.style.color = "#ff9a6c";
  clearTimeout(_saveFailTimer);
  _saveFailTimer = setTimeout(function () {
    f.textContent = f.dataset.orig || f.textContent;
    f.style.color = "";
    delete f.dataset.fail;
  }, 4000);
}

try {
  var initLocks = document.querySelectorAll(".toggle");
  for (var li = 0; li < initLocks.length; li++) { initLocks[li].classList.add("init-lock"); }
  chrome.storage.local.get(["encodeEnabled", "decodeEnabled", "signatureEnabled", "format", "lang", "versionEnabled", "mirrorEnabled", "_mirPendingFrom", "reverseChat", "copyDirLabel", "barAlways", "cacheEnabled", "cacheChunk", "cacheKeep", "uiTheme"], function (d) {
    d = d || {};
    applyUiTheme(d.uiTheme);
    // 编码默认关闭：官网已原生支持多语言聊天，编码只在需要兼容旧版用户时手动开启
    var ena = d.encodeEnabled !== undefined ? d.encodeEnabled : false;
    var dec = d.decodeEnabled !== undefined ? d.decodeEnabled : true;
    var sig = d.signatureEnabled !== undefined ? d.signatureEnabled : true;
    var ver = d.versionEnabled !== undefined ? d.versionEnabled : true;
    var mir = d.mirrorEnabled !== undefined ? d.mirrorEnabled : true;
    var rev = d.reverseChat !== undefined ? d.reverseChat : false;
    var cdir = d.copyDirLabel !== undefined ? d.copyDirLabel : true;
    var bar = d.barAlways !== undefined ? d.barAlways : false;
    var cacheOn = d.cacheEnabled !== undefined ? d.cacheEnabled : true;
    var cacheChunkVal = d.cacheChunk || 50;
    var cacheKeepVal = d.cacheKeep || 0;
    var fmt = d.format || "v2";
    if (fmt === "v1") sig = true;
    tglOn.checked = ena;
    tglDec.checked = dec;
    tglSig.checked = sig;
    tglVer.checked = ver;
    tglMir.checked = mir;
    tglRev.checked = rev;
    tglCdir.checked = cdir;
    tglBar.checked = bar;
    cacheChunkInp.value = cacheChunkVal;
    cacheKeepInp.value = cacheKeepVal;
    _cacheKeepDays = cacheKeepVal;
    applyCacheEnabled(cacheOn, false);
    _mirOriginal = d._mirPendingFrom !== undefined ? d._mirPendingFrom : mir;
    fmtVal = fmt;
    setFmtText(fmt);
    lang = d.lang || "en";
    langVal = lang;
    applyUiTheme(d.uiTheme);
    setLangText(lang);
    localize(lang);
    // 语言已从 storage 加载：轮盘若已按默认 en 初始化，立即重排 transform 对齐当前语言
    // （不设窗口尺寸，保持收起基准，首次展开时才有伸长动画）
    try { layoutLang(); } catch (e) {}
    if (d._mirPendingFrom !== undefined && d._mirPendingFrom !== mir) showMirToast();
    checkVersion();
    requestAnimationFrame(function () {
      document.body.classList.add("open");
      if (IS_TAB_VIEW && URL_PARAMS.get("tab") === "backup") jumpToPageInstant("pageBackup");
      else syncPagesHeight(false);
    });
    setTimeout(function () { void document.body.offsetHeight; requestAnimationFrame(function () { for (var lu = 0; lu < initLocks.length; lu++) { initLocks[lu].classList.remove("init-lock"); } document.body.classList.remove("pre-open"); initLangWheel(); }); }, 600);
  });
} catch (e) {
  var initLocks2 = document.querySelectorAll(".toggle");
  for (var li2 = 0; li2 < initLocks2.length; li2++) { initLocks2[li2].classList.add("init-lock"); }
  localize("en");
  checkVersion();
  applyCacheEnabled(true, false);
  cacheChunkInp.value = 50;
  cacheKeepInp.value = 0;
  requestAnimationFrame(function () {
    document.body.classList.add("open");
    if (IS_TAB_VIEW && URL_PARAMS.get("tab") === "backup") jumpToPageInstant("pageBackup");
    else syncPagesHeight(false);
  });
  setTimeout(function () { void document.body.offsetHeight; requestAnimationFrame(function () { for (var lu2 = 0; lu2 < initLocks2.length; lu2++) { initLocks2[lu2].classList.remove("init-lock"); } document.body.classList.remove("pre-open"); initLangWheel(); }); }, 600);
}

// ===== 多页导航：主面板 / 编码 / 缓存设置 / 空间管理（年→月→日→内容）/ 回收站 =====
// 所有页面在 DOM 中横向排列，切换 = 轨道 translateX + 容器高度过渡，右侧进入/退出
var PAGE_IDS = ["pageMain", "pageEnc", "pageCache", "pageCacheYears", "pageCacheMonths", "pageCacheDays", "pageCacheDay", "pageTrash", "pageBackup"];
var _pageEls = [], _pageIdx = 0, _pageStack = [];
(function initPageEls() {
  for (var i = 0; i < PAGE_IDS.length; i++) {
    var el = document.getElementById(PAGE_IDS[i]);
    _pageEls.push(el);
    // 所有页绝对定位叠放（CSS 见 .page），靠 left 横向排列；
    // 非当前页 display:none —— 只让当前页决定 .pages 的滚动范围，
    // 否则最高的那一页（主面板 431px）会把缓存页（~250px）撑出可滚假空白。
    if (el) { el.style.left = (i * 100) + "%"; if (i !== 0) el.style.display = "none"; }
  }
})();

function currentPageEl() { return _pageEls[_pageIdx] || pageMain; }
var _trackHideTimer = null;
function setTrack(idx, from) {
  // 滑动期间旧页与目标页都要在布局里（否则没有滑入/滑出动画），
  // 动画结束后把其余页 display:none，让 scrollHeight 回到当前页的真实高度。
  clearTimeout(_trackHideTimer);
  for (var i = 0; i < _pageEls.length; i++) {
    if (!_pageEls[i]) continue;
    if (i === idx || i === from) _pageEls[i].style.display = "";
    else _pageEls[i].style.display = "none";
  }
  pageTrack.style.transform = "translateX(" + (-idx * 100) + "%)";
  _trackHideTimer = setTimeout(function () {
    for (var k = 0; k < _pageEls.length; k++) {
      if (_pageEls[k] && k !== _pageIdx) _pageEls[k].style.display = "none";
    }
  }, 380);
}

// 当前页里展开的下拉菜单是绝对定位，不占用页面高度 → 临时把容器撑高，避免被 footer/窗口裁剪
function pageOverflowPx() {
  var page = currentPageEl();
  var menu = page.querySelector(".dropdown--overlay.open .drop-menu");
  if (!menu) return 0;
  var pr = page.getBoundingClientRect(), mr = menu.getBoundingClientRect();
  return Math.max(0, Math.ceil(mr.bottom - pr.bottom) + 10);
}

// 弹窗高度上限 600px（Chrome 扩展 popup 的硬上限），减去 header 与 footer 就是中间区域
// 能用多少。超过它以后**不许**再把 pages 撑高——那会把 header/footer 一起顶出视口、
// 让整个弹窗出现滚动条（用户实测："内容全被往下顶，还出滚动条"）。
// 现在超出的部分由 .pages 自己的 overflow-y:auto 在卡片内部滚动，header/署名原地不动。
var POPUP_MAX_H = 600;
function maxPagesHeight() {
  var head = document.querySelector(".header");
  var foot = document.querySelector(".footer");
  var chrome = (head ? head.offsetHeight : 0) + (foot ? foot.offsetHeight : 0);
  return Math.max(180, POPUP_MAX_H - chrome);
}

// 高度落地规则（唯一出口，goPage / syncPagesHeight / 异步校正都走这里）：
// 变高变矮都走同一条 340ms 过渡 —— 用户 2026-11-18 明确要求「进入子页有动画，退出也要有」。
// 「下边缘先盖住红色按钮再回弹」的真凶不是过渡本身，而是**测量时机**：缓存统计是异步读
// storage 的，goPage 量到的是空页高度，380ms 后数据回来才变成真实高度 → 盒子先缩再长。
// 那条已在 onPageShown / _pageFillPending 里修掉：内容没渲染完就不落地高度。
// 高度过渡期间必须锁住 .pages 的纵向滚动：
// 过渡中间帧 .pages 恒等于"动画当前值"，而内容是最终高度 → 中间帧必然 scrollHeight>clientHeight
// → overflow-y:auto 立刻长出滚动条，而 Windows Chrome 的滚动条**占布局宽度**（6px），
// 于是整个卡片在动画期间被挤窄一下、动画结束又弹回来（用户实测截图红框）。
// 窗口高度只会跟着 .pages 走，动画本身不需要滚动条参与，锁掉即可。
var _ovLockTimer = null;
function lockPagesOverflow(ms) {
  pages.style.overflowY = "hidden";
  clearTimeout(_ovLockTimer);
  _ovLockTimer = setTimeout(function () {
    _ovLockTimer = null;
    pages.style.overflowY = "";   // 回到样式表的 auto：内容真超长时静止态仍可滚
  }, ms || 400);
}

function setPagesHeightAnimated(h1) {
  var h0 = pages.getBoundingClientRect().height;
  if (Math.abs(h1 - h0) < 1) return;
  lockPagesOverflow(400);
  pages.style.height = h0 + "px";
  void pages.offsetHeight;      // 钉住现值再设目标，过渡才会真的从 h0 跑到 h1
  pages.style.height = h1 + "px";
}

function syncPagesHeight(animate) {
  var want = currentPageEl().offsetHeight + pageOverflowPx();
  var h = Math.min(want, maxPagesHeight());
  if (!animate) {
    pages.style.transition = "none";
    pages.style.height = h + "px";
    void pages.offsetHeight;
    pages.style.transition = "";
    return;
  }
  if (Math.abs(pages.offsetHeight - h) < 1) return;   // 已经在目标高度：别再触发一次过渡
  setPagesHeightAnimated(h);
}

// 页内内容高度变化（警告卡片展开/收起、下拉展开、语言轮盘伸长）用这个：
// 卡片高度逐帧贴着内容走，不加过渡。
// 之前是「内容自己 300ms 过渡 + 380ms 后 pages 才动画一次」，中间那 80ms 内容已经缩了、
// 卡片边缘还没动，随后边缘再滑一下 —— 就是用户说的"收起时下边缘回弹"。
var _followRaf = 0;
function followPagesHeight(ms) {
  var t0 = performance.now();
  var dur = ms || 360;
  if (_followRaf) cancelAnimationFrame(_followRaf);
  lockPagesOverflow(dur + 60);   // 同一条理由：逐帧改高度时不许滚动条插进来挤宽度
  pages.style.transition = "none";
  (function tick() {
    var h = Math.min(currentPageEl().offsetHeight + pageOverflowPx(), maxPagesHeight());
    pages.style.height = h + "px";
    if (performance.now() - t0 < dur) { _followRaf = requestAnimationFrame(tick); return; }
    _followRaf = 0;
    pages.style.transition = "";
    syncPagesHeight(true);   // 收尾对齐（内容若已到位，这里是一次 no-op）
  })();
}
var _pagesHtTimer = null;
var _pageFillPending = false;   // 目标页内容异步填充中（见 onPageShown 返回值）
function schedulePagesHeight() {
  clearTimeout(_pagesHtTimer);
  _pagesHtTimer = setTimeout(function () { syncPagesHeight(true); }, 380);
}
function goPage(target, push) {
  var idx;
  if (typeof target === "number") idx = target;
  else {
    var el = typeof target === "string" ? document.getElementById(target) : target;
    idx = _pageEls.indexOf(el);
  }
  if (idx < 0 || idx >= _pageEls.length || idx === _pageIdx) return;
  if (push !== false) _pageStack.push(_pageIdx);
  var from = _pageIdx;
  _pageIdx = idx;
  setTrack(idx, from);
  // 先渲染目标页再测高度：缓存页等内容是异步填充的，若先测高度会得到"空页高度"，
  // 380ms 后再改成真实高度 → 下边缘先缩后弹（用户实测的"下边缘动画错误"）
  _pageFillPending = !!onPageShown(idx);
  var h1 = Math.min(currentPageEl().offsetHeight + pageOverflowPx(), maxPagesHeight());
  // 变高变矮统一走 340ms 过渡（规则见 setPagesHeightAnimated 注释）：
  // 用户明确要求进入子页和退出都有动画。之前"变高一帧到位"虽然消除了中间帧裁剪，
  // 但退出时下边缘瞬间跳变，被用户打回。
  // 文档高度由 .pages 的 height 决定，所以窗口边缘与卡片同步。
  if (_pageFillPending) {
    // 目标页内容异步填充中：h1 是"空页高度"，落地它就会变成
    // 「先缩/长到空页高度 → 数据回来再弹回真实高度」（用户实测：下边缘先盖住红色按钮再回弹）。
    // 保持当前高度不动，等 onPageShown 的回调里 syncPagesHeight(true) 一次落定；
    // 380ms 兜底只防"回调根本没来"（例如缓存被禁用）。
    schedulePagesHeight();
  } else {
    setPagesHeightAnimated(h1);
  }
  // storage 异步回调可能晚于首帧测量：下一帧再校正一次（此时内容通常已渲染完），
  // 仍不完整则由各 onPageShown 回调里的 syncPagesHeight 兜底
  requestAnimationFrame(function () {
    if (_pageIdx !== idx) return;
    if (_pageFillPending) return;          // 等填充回调，别用空页高度覆盖
    var h2 = Math.min(currentPageEl().offsetHeight + pageOverflowPx(), maxPagesHeight());
    if (Math.abs(h2 - pages.offsetHeight) > 1) setPagesHeightAnimated(h2);
  });
  try { closeDropdown(fmtDD); } catch (e) {}
  try { closeDropdown(langDD); } catch (e) {}
}
function jumpToPageInstant(pageId) {
  var el = document.getElementById(pageId);
  var idx = _pageEls.indexOf(el);
  if (idx < 0) { syncPagesHeight(false); return; }
  _pageIdx = idx;
  for (var i = 0; i < _pageEls.length; i++) {
    if (_pageEls[i]) _pageEls[i].style.display = (i === idx) ? "" : "none";
  }
  pageTrack.style.transition = "none";
  pageTrack.style.transform = "translateX(" + (-idx * 100) + "%)";
  void pageTrack.offsetHeight;
  pageTrack.style.transition = "";
  onPageShown(idx);
  if (pageId === "pageBackup") {
    if (cfgImportBtn) cfgImportBtn.classList.toggle("cache-btn--primary", IMPORT_MODE === "cfg");
    if (fullImportBtn) fullImportBtn.classList.toggle("cache-btn--primary", IMPORT_MODE === "full");
  }
  syncPagesHeight(false);
}
function goBack() {
  var prev = _pageStack.length ? _pageStack.pop() : 0;
  goPage(prev, false);
}

// 编码开关 / 缓存入口：整行（含文字区）都可点进子页；只有开关自己拦截。
// 文字仍可拖选：单击（无选区）一定进入；长按拖动产生选区后松手不进入。
function bindLinkRow(el, pageId) {
  if (!el) return;
  el.addEventListener("click", function (e) {
    var t = e.target;
    if (t && t.closest && t.closest(".toggle")) return;
    try {
      if (window.getSelection && String(window.getSelection()).length > 0) return;
    } catch (err) {}
    goPage(pageId);
  });
}
bindLinkRow(settingEnc, "pageEnc");
bindLinkRow(settingCache, "pageCache");
bindLinkRow(settingBackup, "pageBackup");
(function bindBackBtns() {
  var list = document.querySelectorAll(".back-btn[data-back]");
  for (var i = 0; i < list.length; i++) {
    list[i].addEventListener("click", function (e) { e.stopPropagation(); goBack(); });
  }
})();

// 编码警告卡片：开启编码时展开，点"我已知晓"关闭
function showEncWarn() {
  warnEncBox.style.display = "flex";
  requestAnimationFrame(function () {
    warnEncBox.style.maxHeight = "220px";
    warnEncBox.style.opacity = "1";
    warnEncBox.style.padding = "8px 10px";
    warnEncBox.style.margin = "8px 0";
    followPagesHeight(340);   // 卡片高度逐帧跟随警告展开，不再等 380ms 兜底
  });
}
function hideEncWarn() {
  warnEncBox.style.maxHeight = "0";
  warnEncBox.style.opacity = "0";
  warnEncBox.style.padding = "0 10px";
  warnEncBox.style.margin = "0";
  setTimeout(function () {
    if (parseFloat(warnEncBox.style.maxHeight) === 0) warnEncBox.style.display = "none";
  }, 320);
  followPagesHeight(340);   // 与收起动画同一条时钟 → 不会"内容先缩、边缘后弹"
}
encAckBtn.addEventListener("click", function () { encWarnAcked = true; hideEncWarn(); });

tglOn.addEventListener("change", function () {
  save("encodeEnabled", this.checked);
  // 首次开启：展示与 V1.2 同款的警告卡片（每次会话首次开启都提示，可点"我已知晓"关闭）
  if (this.checked && !encWarnAcked) showEncWarn();
  else if (!this.checked) hideEncWarn();
});

tglRev.addEventListener("change", function () {
  var want = this.checked;
  save("reverseChat", want);
  watchReverseApplied(want);
});

// 反向开关的落地回执校验。
// content.js 落地后经 bridge 把**实际 DOM 状态**写进 storage._revAck（bridge.js 的 rev-ack 分支）。
// 1.1s 内拿不到匹配的回执 → 页面侧根本没收到（最典型：刚在扩展管理页点了"重新加载"，
// 页面里那份 bridge.js 已经失去扩展上下文，chrome API 全部抛错）。这种只能刷新游戏页面，
// 所以直接把话写在行描述里，别让人以为是开关坏了。
var _revWatchTimer = null;
function watchReverseApplied(want) {
  clearTimeout(_revWatchTimer);
  var t0 = Date.now() - 300;      // 容差：回执时间戳可能略早于此刻
  _revWatchTimer = setTimeout(function () {
    chrome.storage.local.get(["_revAck"], function (d) {
      var dRev = document.getElementById("dRev");
      if (!dRev) return;
      var a = d && d._revAck;
      if (a && a.v === want && a.t >= t0) {
        if (dRev.dataset.orig) { dRev.textContent = dRev.dataset.orig; dRev.style.color = ""; delete dRev.dataset.orig; }
        return;
      }
      if (!dRev.dataset.orig) dRev.dataset.orig = dRev.textContent;
      // 两种可能都要说：页面侧收不到（扩展刚重载）／设置根本没写进 storage（磁盘满、
      // 或 profile 写失败）。后者在 popup 控制台表现为 "[popup] save err:"。
      dRev.textContent = "⚠ 开关未生效：先刷新游戏页面；磁盘空间不足也会导致设置写不进去";
      dRev.style.color = "#ff9a6c";
    });
  }, 1100);
}

tglCdir.addEventListener("change", function () {
  save("copyDirLabel", this.checked);
});

tglDec.addEventListener("change", function () {
  save("decodeEnabled", this.checked);
});

tglBar.addEventListener("change", function () {
  save("barAlways", this.checked);
});

tglVer.addEventListener("change", function () {
  save("versionEnabled", this.checked);
});

tglSig.addEventListener("change", function () {
  if (fmtVal === "v1" && !this.checked && !sigWarnShown) {
    this.checked = true;
    var sigWrap = this.closest(".toggle");
    sigWrap.classList.add("shake");
    setTimeout(function () {
      sigWrap.classList.remove("shake");
    }, 400);
    showSigV1Warn();
    sigWarnShown = true;
    return;
  }
  if (fmtVal === "v1" && !this.checked && sigWarnShown) {
    var sigWrap = this.closest(".toggle");
    sigWrap.classList.add("off-red");
    sigWarnShown = false;
  }
  if (fmtVal === "v1" && this.checked) {
    var sigWrap = this.closest(".toggle");
    sigWrap.classList.remove("off-red");
    hideSigV1Warn();
    sigWarnShown = false;
  }
  save("signatureEnabled", this.checked);
});

var _mirOriginal = null;
var _mirHideTimer = null;
var _mirShowRaf = null;
var _mirAnimGen = 0;

function showMirToast() {
  _mirAnimGen++;
  if (_mirHideTimer) {
    clearTimeout(_mirHideTimer);
    _mirHideTimer = null;
  }
  if (_mirShowRaf) {
    cancelAnimationFrame(_mirShowRaf);
    _mirShowRaf = null;
  }
  var gen = _mirAnimGen;
  mirToastText.textContent = t("mirRefresh", lang);
  mirToastBtn.textContent = t("mirBtn", lang);
  mirRow.style.display = "flex";
  _mirShowRaf = requestAnimationFrame(function () {
    _mirShowRaf = null;
    if (gen !== _mirAnimGen) return;
    mirRow.style.maxHeight = "50px";
    mirRow.style.opacity = "1";
    mirRow.style.margin = "4px 0 0";
    schedulePagesHeight();
  });
}

function hideMirToast() {
  _mirAnimGen++;
  if (_mirShowRaf) {
    cancelAnimationFrame(_mirShowRaf);
    _mirShowRaf = null;
  }
  var gen = _mirAnimGen;
  mirRow.style.maxHeight = "0";
  mirRow.style.opacity = "0";
  mirRow.style.margin = "0";
  schedulePagesHeight();
  if (_mirHideTimer) clearTimeout(_mirHideTimer);
  _mirHideTimer = setTimeout(function () {
    _mirHideTimer = null;
    if (gen !== _mirAnimGen) return;
    mirRow.style.display = "none";
  }, 300);
}

tglMir.addEventListener("change", function () {
  save("mirrorEnabled", this.checked);
  if (this.checked !== _mirOriginal) {
    save("_mirPendingFrom", _mirOriginal);
    showMirToast();
  } else {
    chrome.storage.local.remove("_mirPendingFrom");
    hideMirToast();
  }
});

mirToastBtn.addEventListener("click", function () {
  chrome.storage.local.remove("_mirPendingFrom");
  _mirOriginal = tglMir.checked;
  hideMirToast();
  chrome.tabs.query({ url: ["*://cdn.tanktrouble.com/*", "*://beta.tanktrouble.com/*"] }, function (tabs) {
    tabs.forEach(function (tab) { chrome.tabs.reload(tab.id); });
    window.close();
  });
});

// 自定义下拉：辅助函数（设置显示文字 + 高亮当前项）
function setFmtText(val) {
  var item = fmtMenu.querySelector('.drop-item[data-val="' + val + '"]');
  if (item && fmtText) fmtText.textContent = item.textContent;
  var items = fmtMenu.querySelectorAll(".drop-item");
  for (var i = 0; i < items.length; i++) { items[i].classList.toggle("active", items[i].getAttribute("data-val") === val); }
}
function setLangText(val) {
  var item = langItemsEl.querySelector('.drop-item[data-val="' + val + '"]');
  if (item && langText) langText.textContent = item.textContent;
  var items = langItemsEl.querySelectorAll(".drop-item");
  for (var j = 0; j < items.length; j++) { items[j].classList.toggle("active", items[j].getAttribute("data-val") === val); }
}

// ===== 语言轮盘：当前语言固定在按钮位置，列表上下滚动，停止时吸附 =====
var LANG_ITEM_H = 24;          // 每项高度
var LANG_ANIM = ".34s cubic-bezier(0.2,0.8,0.2,1)";   // 窗口/列表统一动画（同时长同曲线，避免错位空白）
var LANG_LIST = [];            // {val, el}
var langScroll = 0;            // 滚动偏移（滚动中浮点，吸附后归0）
var langSnapTimer = null;      // 滚轮停止后吸附定时器

function langIdx() {
  for (var i = 0; i < LANG_LIST.length; i++) if (LANG_LIST[i].val === langVal) return i;
  return 0;
}
function langTranslate() {
  return -langIdx() * LANG_ITEM_H + langScroll;   // items 容器位移
}
function layoutLang() {
  langItemsEl.style.transform = "translateY(" + langTranslate() + "px)";
  var cur = langIdx();
  for (var i = 0; i < LANG_LIST.length; i++) LANG_LIST[i].el.classList.toggle("active", i === cur);
  var c = LANG_LIST[cur];
  if (c && langText) langText.textContent = c.el.textContent;
}
// 窗口大小随当前项位置动态伸缩：上边缘最多 6 项、下边缘最多 3 项；
// 内容不足时窗口收缩贴合实际内容，避免大片留白
function updateWheelSize() {
  var cur = langIdx();
  var above = Math.min(6, cur);
  var below = Math.min(3, LANG_LIST.length - 1 - cur);
  langWheel.style.top = (-above * LANG_ITEM_H) + "px";
  langWheel.style.height = ((above + 1 + below) * LANG_ITEM_H) + "px";
  langItemsEl.style.top = (above * LANG_ITEM_H) + "px";   // wheel 无布局边框，当前项行直接 = 按钮行
}
// 选择预览：只更新选中状态与按钮文字，不写入存储、不切换界面（退出列表时才保存）
function previewLang(val) {
  langVal = val;
  setLangText(val);
  layoutLang();
}
// 提交：退出语言列表时保存（立即，不影响布局）并应用界面语言（动画完成后，避免布局变化干扰动画）
function commitLangSave() {
  save("lang", langVal);
}
function commitLangApply() {
  // 语言切换会改变各标签文字长度 → 行高（换行数）变化 → 下方所有块跳位。
  // 用行高过渡动画平滑化：后续块随流式布局逐帧跟随移动，替代瞬间跳变
  animateRowHeights(function () { localize(langVal); });
  checkVersion();
}
// 面板布局平滑过渡：记录各块行高 → 执行布局变化（fn）→ 变高的块从旧高过渡到新高。
// 流式布局下后续块随每帧重排自动跟随，无需 FLIP 变换（避免过渡期 hit-test 错位）
var langSwapTimer = null;
function animateRowHeights(fn) {
  // 只平滑主面板内部块：pages 高度由 syncPagesHeight 统一控制（子页不参与语言切换）
  var rows = document.querySelectorAll("#pageMain > *");
  var snap = [], i;
  for (i = 0; i < rows.length; i++) snap.push({ el: rows[i], h: rows[i].offsetHeight });
  fn();
  var anim = [];
  for (i = 0; i < snap.length; i++) {
    var s = snap[i], h1 = s.el.offsetHeight;
    if (Math.abs(h1 - s.h) > 0.5) {          // 隐藏(display:none)块高 0=0 不会进动画
      s.el.style.transition = "none";
      s.el.style.height = cssInnerH(s.el, s.h) + "px";
      s.el.style.overflow = "hidden";        // 收缩过渡时旧内容不溢出压到下一块
      anim.push({ el: s.el, h: h1 });
    }
  }
  if (!anim.length) return;
  void document.body.offsetHeight;           // 强制重排，让起始高度先生效再过渡
  for (i = 0; i < anim.length; i++) {
    anim[i].el.style.transition = "height .32s cubic-bezier(0.2, 0.8, 0.2, 1)";
    anim[i].el.style.height = cssInnerH(anim[i].el, anim[i].h) + "px";
  }
  clearTimeout(langSwapTimer);
  langSwapTimer = setTimeout(function () {
    for (i = 0; i < anim.length; i++) {
      anim[i].el.style.transition = "";
      anim[i].el.style.height = "";          // 释放回 auto，文字再换行不受限
      anim[i].el.style.overflow = "";
    }
    syncPagesHeight(true);                   // 行高动画结束后，容器高度跟随新的面板高度
  }, 400);
}
// offsetHeight 换算为 style.height 所需高度：本页全局 * { box-sizing: border-box }，
// style.height 即总高直接用；content-box 元素才需扣 padding+border
function cssInnerH(el, outer) {
  var cs = getComputedStyle(el);
  if (cs.boxSizing === "border-box") return outer;
  return outer - (parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) +
    parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth));
}
// 吸附：滚动停止后把最近项对齐到按钮位置；单次滚动不足半格时按滚动方向至少移一格，避免"滚一下又弹回"
var langSnapTimer = null;
var langSnapClearTimer = null;   // 吸附动画结束后清理 inline transition（单一定时器，滚动续期防误清）
function snapLang() {
  var cur = langIdx();
  var translate = langTranslate();
  var newCur = -Math.round(translate / LANG_ITEM_H);
  if (langScroll !== 0 && newCur === cur) {
    newCur = langScroll > 0 ? cur - 1 : cur + 1;
  }
  if (newCur < 0) newCur = 0;
  if (newCur > LANG_LIST.length - 1) newCur = LANG_LIST.length - 1;
  langScroll = 0;
  if (newCur !== cur && LANG_LIST[newCur]) previewLang(LANG_LIST[newCur].val);
  // 吸附手感干脆：wheel 的 top/height 与 items 的 transform/top 用同一条短促曲线同步过渡——
  // 同步才能保证吸附全程当前项钉在按钮位置（不同时长会出现"列表先停、窗口再跟"的两段式粘滞）
  var SNAP = "cubic-bezier(0.2, 0.8, 0.2, 1)";
  clearTimeout(langSnapClearTimer);
  langWheel.style.transition = "top .28s " + SNAP + ", height .28s " + SNAP;
  langItemsEl.style.transition = "transform .28s " + SNAP + ", top .28s " + SNAP;
  layoutLang();
  updateWheelSize();
  langSnapClearTimer = setTimeout(function () {
    langWheel.style.transition = "";
    langItemsEl.style.transition = "";
  }, 340);
}
// 点击某项：滚动动画到该项并选中（保持展开，可继续滚轮微调）；点击当前项（模拟按钮）则收起
var langPickClearTimer = null;
function onLangPick(i) {
  var cur = langIdx();
  if (i === cur) { closeDropdown(langDD); return; }
  langScroll = 0;
  clearTimeout(langSnapClearTimer);
  clearTimeout(langPickClearTimer);
  // 起点：当前项（无过渡）——先把 inline transition 清掉，避免沿用上一次动画的中间值
  langWheel.style.transition = "none";
  langItemsEl.style.transition = "none";
  layoutLang();
  void langItemsEl.offsetWidth;
  // 终点：窗口 top/height 与列表 transform/top 用同一条曲线同时长——
  // 任何不同步都会在中间帧露出空白（窗口已缩、列表还没跟上）
  langWheel.style.transition = "top " + LANG_ANIM + ", height " + LANG_ANIM;
  langItemsEl.style.transition = "transform " + LANG_ANIM + ", top " + LANG_ANIM;
  previewLang(LANG_LIST[i].val);           // 选中预览（退出列表时才保存）
  updateWheelSize();
  langPickClearTimer = setTimeout(function () {
    langWheel.style.transition = "";
    langItemsEl.style.transition = "";
  }, 380);
}
var langWheelInit = false;     // 轮盘只初始化一次（多处调用防重复绑定）
function initLangWheel() {
  if (langWheelInit) return;
  langWheelInit = true;
  var items = langItemsEl.querySelectorAll(".drop-item");
  for (var i = 0; i < items.length; i++) {
    LANG_LIST.push({ val: items[i].getAttribute("data-val"), el: items[i] });
  }
  for (var m = 0; m < LANG_LIST.length; m++) {
    (function (idx, el) {
      el.addEventListener("click", function (e) {
        e.stopPropagation();
        onLangPick(idx);
      });
    })(m, LANG_LIST[m].el);
  }
  layoutLang();
  // 不在此设置窗口尺寸（updateWheelSize）：保持 CSS 收起基准（top 0/height 24），
  // 首次展开时 rAF 再设置展开值，确保展开动画从按钮位置触发
}
// 滚轮滚动：自由滚动 + 停止后吸附（轮盘惯性）。
// 绑定到 window 捕获阶段：无论鼠标落在按钮/列表/遮罩哪一层都能捕获，避免部分区域滚不动
window.addEventListener("wheel", function (e) {
  if (!langDD.classList.contains("open")) return;
  if (!langDD.contains(e.target)) return;   // 鼠标在轮盘区域外：不处理（不阻止默认）
  e.preventDefault();
  // 每格滚动带短促滑动 + 步进与 deltaY 成比例（一格滚轮 ≈ 一整项，快速滚动线性累积跟手），
  // 停止 90ms 后吸附对齐
  clearTimeout(langSnapClearTimer);
  langItemsEl.style.transition = "transform .16s cubic-bezier(0.2, 0.8, 0.2, 1)";
  langScroll -= e.deltaY * (LANG_ITEM_H / 100);   // Chrome 滚轮一格 deltaY=100 → 24px = 1 项
  layoutLang();
  clearTimeout(langSnapTimer);
  langSnapTimer = setTimeout(snapLang, 90);
}, { passive: false });

function closeDropdown(dd) {
  if (!dd || !dd.classList.contains("open")) return;
  if (dd === langDD) {
    commitLangSave();           // 立即保存（storage 写入不影响布局）
    // 清理滚动残留：滚动后未吸附就退出时 langScroll 非零，避免再展开时列表偏移
    langScroll = 0;
    clearTimeout(langSnapClearTimer);
    clearTimeout(langPickClearTimer);
    // 收起基准 = 按钮位置（top 0）：窗口与列表用统一过渡（同时长同曲线），
    // 全程当前项钉在按钮行、窗口不露空白；先清残留 inline 再重设，防"选择动画未结束就收起"的跳变
    langWheel.style.transition = "top " + LANG_ANIM + ", height " + LANG_ANIM;
    langItemsEl.style.transition = "transform " + LANG_ANIM + ", top " + LANG_ANIM;
    layoutLang();
    langWheel.style.top = "0px";
    langWheel.style.height = "24px";
    langItemsEl.style.top = "0px";   // 当前项行 = 按钮位置（wheel 无布局边框，无需补偿）
    clearTimeout(langHideTimer);
    langHideTimer = setTimeout(function () {   // 收缩动画结束后隐藏并应用界面语言
      if (langDD.classList.contains("open")) return;   // 已重新打开：不隐藏、不切换，让展开动画继续
      // 露出瞬间暂时禁用按钮 transition：收起期间按钮被轮盘盖住未获得 hover（灰底灰框），
      // 露出时 hover 生效若走 .2s 渐变会"绿→灰→绿"闪一下；禁用后 hover 态直接生效与轮盘终态一致
      langBtn.style.transition = "none";
      langWheel.style.opacity = "0";
      langWheel.style.visibility = "hidden";
      langWheel.style.pointerEvents = "";   // 恢复 CSS 默认 none
      langWheel.style.transition = "";
      langItemsEl.style.transition = "";
      // 语言切换会改变面板文字长度/布局高度，必须等收起动画播放完再切换，
      // 否则动画的定位目标基于旧布局，布局一变就错位
      commitLangApply();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { langBtn.style.transition = ""; });   // 恢复正常 hover 渐变
      });
    }, 380);
  }
  dd.classList.remove("open");
  // 下拉收起后菜单不再溢出：容器高度回收（语言轮盘收起动画 380ms，等它结束）
  setTimeout(function () { if (!dd.classList.contains("open")) syncPagesHeight(true); }, 400);
}
function openDropdown(dd) {
  if (!dd) return;
  dd.classList.add("open");
  // 菜单是绝对定位、向下展开；轨道现在按容器高度裁剪（为了弹窗高度跟随卡片），
  // 所以必须把容器撑到能装下菜单，否则最后一项被切掉。
  // 三次尝试：同步（普通下拉，getBoundingClientRect 会强制排版）、下一帧（刚插入的节点）、
  // 400ms（语言轮盘要 380ms 才伸长完，高度是动画中变化的）。都是幂等的。
  var grow = function () { if (dd.classList.contains("open")) syncPagesHeight(false); };
  grow();
  requestAnimationFrame(grow);
  setTimeout(grow, 30);
  setTimeout(grow, 120);
  setTimeout(grow, 400);   // 语言轮盘 380ms 才伸长完
  if (dd === langDD) {
    langWheel.style.opacity = "1";     // 立即显示（无淡入），直接边框伸长
    langWheel.style.visibility = "visible";
    langWheel.style.pointerEvents = "auto";   // 立即可交互：鼠标在按钮上 → 当前项即刻获得 hover，颜色无缝衔接
    // 展开前重新布局：确保 transform 与当前 langVal 一致（首次启动时 storage 可能晚于
    // initLangWheel 加载语言，不重排会导致列表整体偏移一个语言高度）
    layoutLang();
    // 展开动画期间边框绿色（衔接按钮 hover 绿），结束后移除 inline 交给 CSS :has 规则接管
    setLangBorder(true, 380);
    // 先让元素可见渲染一帧，再设置窗口尺寸——否则 transition 不触发（hidden→visible 同帧
    // 改样式时直接用终值渲染，首次展开会"直接出现"没有伸长动画）
    requestAnimationFrame(function () {
      if (!langDD.classList.contains("open")) return;   // 已收起（快速连点）：不展开
      updateWheelSize();
    });
  }
}
// 轮盘边框颜色：展开动画期间强制绿色（衔接），动画结束后移除 class——
// 边框交给 CSS :has 规则接管（hover 当前项绿 / 默认灰），鼠标位置决定状态，
// 过渡结束瞬间天然与按钮（同样 CSS hover）状态同步，不突变
var langBorderTimer = null;
var langHideTimer = null;    // 收起动画结束后的隐藏定时器（无透明度过渡）
function setLangBorder(green, ms) {
  clearTimeout(langBorderTimer);
  langWheel.classList.toggle("frame-green", !!green);
  if (ms) langBorderTimer = setTimeout(function () {
    langWheel.classList.remove("frame-green");   // 移除强制：交给 CSS :has 规则
  }, ms);
}
function toggleDropdown(dd, other) {
  if (dd.classList.contains("open")) closeDropdown(dd);
  else {
    if (other) closeDropdown(other);
    openDropdown(dd);
  }
}
function isDropClick(dd, target) {
  return !!(dd && target && dd.contains(target));
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initLangWheel);
} else {
  initLangWheel();
}

// 按钮点击：切换 open 类（互斥关闭其他下拉）
fmtBtn.addEventListener("mousedown", function (e) {
  e.preventDefault();
  e.stopPropagation();
  toggleDropdown(fmtDD, langDD);
});
langBtn.addEventListener("mousedown", function (e) {
  e.preventDefault();
  e.stopPropagation();
  toggleDropdown(langDD, fmtDD);
});

// 菜单阻止冒泡，避免被 document 的"点外部关闭"误关
function stopDropBubble(el) {
  if (!el) return;
  el.addEventListener("mousedown", function (e) { e.stopPropagation(); });
  el.addEventListener("click", function (e) { e.stopPropagation(); });
}
stopDropBubble(fmtMenu);
stopDropBubble(langWheel);

// 选项点击（格式下拉；语言下拉的轮盘点击在 initLangWheel 内绑定）
(function () {
  var fmtItems = fmtMenu.querySelectorAll(".drop-item");
  for (var k = 0; k < fmtItems.length; k++) {
    fmtItems[k].addEventListener("click", function (e) {
      e.stopPropagation();
      var val = this.getAttribute("data-val");
      fmtVal = val;
      setFmtText(val);
      closeDropdown(fmtDD);
      save("format", val);
      updateWarning();
    });
  }
  // 点击外部关闭（略延迟，避免与按钮 mousedown 同帧误关）
  document.addEventListener("mousedown", function (e) {
    if (fmtBtn.contains(e.target) || langBtn.contains(e.target)) return;
    setTimeout(function () {
      if (fmtDD.classList.contains("open") && !isDropClick(fmtDD, e.target)) closeDropdown(fmtDD);
      if (langDD.classList.contains("open") && !isDropClick(langDD, e.target)) closeDropdown(langDD);
    }, 0);
  });
})();

// 页面语言悬浮彩蛋
var langHoverTimer = null;
var easterEl = null;
document.getElementById("lblLang").addEventListener("mouseenter", function () {
  langHoverTimer = setTimeout(function () {
    if (easterEl) return;
    easterEl = document.createElement("div");
    easterEl.style.cssText = "position:fixed;z-index:9999;left:50%;top:50%;transform:translate(-50%,-50%);background:#333;color:#ccc;padding:8px 14px;border-radius:6px;font-size:12px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.3);pointer-events:none;";
    easterEl.textContent = t("easter", lang);
    document.body.appendChild(easterEl);
    setTimeout(function () {
      if (easterEl) { easterEl.style.opacity = "0"; easterEl.style.transition = "opacity .3s"; }
      setTimeout(function () { if (easterEl) { document.body.removeChild(easterEl); easterEl = null; } }, 300);
    }, 2000);
  }, 5000);
});
document.getElementById("lblLang").addEventListener("mouseleave", function () {
  if (langHoverTimer) { clearTimeout(langHoverTimer); langHoverTimer = null; }
});

copyBtn.addEventListener("click", function () {
  linkInp.select();
  try {
    navigator.clipboard.writeText(linkInp.value).then(function () {
      copyBtn.textContent = t("done", lang);
      setTimeout(function () { copyBtn.textContent = t("copy", lang); }, 1500);
    });
  } catch (e) {
    document.execCommand("copy");
    copyBtn.textContent = t("done", lang);
    setTimeout(function () { copyBtn.textContent = t("copy", lang); }, 1500);
  }
});

resetBtn.addEventListener("click", function () {
  save("_resetRequest", Date.now());
});

// ===== 聊天缓存管理 =====
// 存储结构（与 bridge.js 约定）：
//   ttc:index         { v:1, days: { "YYYY-MM-DD": { n, bytes } } }
//   ttc:d:YYYY-MM-DD  { v:1, msgs: [ { t, fp, html } ] }   按 t 升序
//   回收站：ttc:trash:index / ttc:trash:d:YYYY-MM-DD（同构）
// 所有列表一律按时间从早到晚（最早的通常最先被清理）
var CACHE_INDEX_KEY = "ttc:index", CACHE_DAY_PREFIX = "ttc:d:";
var TRASH_INDEX_KEY = "ttc:trash:index", TRASH_DAY_PREFIX = "ttc:trash:d:";
var _cacheDays = {}, _trashDays = {};
var _cacheYear = "", _cacheMonth = "", _cacheDayDate = "";
var _cacheEnabled = true, _cacheKeepDays = 0;
var _cacheWarnAcked = false, _cacheClearArmed = false, _cacheClearTimer = null;
var _cacheSearchEl = null, _cacheDayRaw = [];

function stGet(keys, cb) {
  try { chrome.storage.local.get(keys, function (d) {
    if (chrome.runtime.lastError) showSaveFail();
    cb(d || {});
  }); }
  catch (e) { cb({}); }
}
function pad2(n) { return (n < 10 ? "0" : "") + n; }
function ymd(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function fmtBytes(n) {
  n = n || 0;
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(2) + " MB";
  return (n / 1024 / 1024 / 1024).toFixed(2) + " GB";
}
function fmtClock(ts) {
  var d = new Date(ts);
  return pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
}
function fmtStamp(ts) {
  var d = new Date(ts);
  return ymd(d) + " " + fmtClock(ts);
}
function fillTpl(str, vals) {
  for (var i = 0; i < vals.length; i++) str = str.replace("{" + i + "}", vals[i]);
  return str;
}

function loadCacheIndex(cb) {
  stGet([CACHE_INDEX_KEY, TRASH_INDEX_KEY], function (d) {
    _cacheDays = (d[CACHE_INDEX_KEY] && d[CACHE_INDEX_KEY].days) || {};
    _trashDays = (d[TRASH_INDEX_KEY] && d[TRASH_INDEX_KEY].days) || {};
    if (cb) cb();
  });
}
function cacheStats() {
  var s = { bytes: 0, msgs: 0, days: 0, tBytes: 0, tMsgs: 0, tDays: 0 }, k;
  for (k in _cacheDays) {
    if (!_cacheDays.hasOwnProperty(k)) continue;
    s.days++; s.msgs += _cacheDays[k].n || 0; s.bytes += _cacheDays[k].bytes || 0;
  }
  for (k in _trashDays) {
    if (!_trashDays.hasOwnProperty(k)) continue;
    s.tDays++; s.tMsgs += _trashDays[k].n || 0; s.tBytes += _trashDays[k].bytes || 0;
  }
  return s;
}

function renderCacheSummary() {
  if (!cacheSummary) return;
  var s = cacheStats();
  var html = "<b>" + t("storage", lang) + "</b>: " +
    fillTpl(t("statLine", lang), [fmtBytes(s.bytes), s.msgs, s.days]);
  if (s.tDays) html += "<br>" + t("trash", lang) + ": " +
    fillTpl(t("statLine", lang), [fmtBytes(s.tBytes), s.tMsgs, s.tDays]);
  if (!s.days) html += "<br><span style='color:var(--tt-text-faint)'>" + t("noData", lang) + "</span>";
  else html += "<br><span style='color:var(--tt-text-muted)'>" + t("saveHint", lang) + "</span>";
  cacheSummary.innerHTML = html;
}

function emptyEl(text) {
  var el = document.createElement("div");
  el.className = "cache-empty";
  el.textContent = text;
  return el;
}
function makeCacheItem(title, sub, sizeText, onOpen) {
  var row = document.createElement("div");
  row.className = "cache-item";
  var main = document.createElement("div");
  main.className = "cache-item-main";
  var t1 = document.createElement("div");
  t1.className = "cache-item-title"; t1.textContent = title;
  var t2 = document.createElement("div");
  t2.className = "cache-item-sub"; t2.textContent = sub;
  main.appendChild(t1); main.appendChild(t2);
  var size = document.createElement("span");
  size.className = "cache-item-size"; size.textContent = sizeText;
  row.appendChild(main); row.appendChild(size);
  if (onOpen) row.addEventListener("click", onOpen);
  else row.classList.add("cache-item--static");
  return row;
}
function makeMiniBtn(label, warn, onClick) {
  var b = document.createElement("button");
  b.type = "button";
  b.className = "cache-mini" + (warn ? " cache-mini--warn" : "");
  b.textContent = label;
  b.addEventListener("click", function (e) { e.stopPropagation(); onClick(); });
  return b;
}

// ---- 年 → 月 → 日（全部升序） ----
function renderYears() {
  if (!cacheYearsList) return;
  cacheYearsList.innerHTML = "";
  var s = cacheStats();
  cacheYearsSummary.textContent = fillTpl(t("statLine", lang), [fmtBytes(s.bytes), s.msgs, s.days]);
  var years = {}, k;
  for (k in _cacheDays) {
    if (!_cacheDays.hasOwnProperty(k)) continue;
    var y = k.slice(0, 4);
    if (!years[y]) years[y] = { bytes: 0, msgs: 0, days: 0 };
    years[y].bytes += _cacheDays[k].bytes || 0;
    years[y].msgs += _cacheDays[k].n || 0;
    years[y].days++;
  }
  var keys = Object.keys(years).sort();
  if (!keys.length) { cacheYearsList.appendChild(emptyEl(t("noData", lang))); return; }
  keys.forEach(function (year) {
    var v = years[year];
    cacheYearsList.appendChild(makeCacheItem(
      year,
      fillTpl(t("statLine", lang), [fmtBytes(v.bytes), v.msgs, v.days]),
      fmtBytes(v.bytes),
      function () { _cacheYear = year; renderMonths(year); goPage("pageCacheMonths"); }
    ));
  });
}
function renderMonths(year) {
  if (!cacheMonthsList) return;
  cacheMonthsTitle.textContent = year;
  cacheMonthsList.innerHTML = "";
  var months = {}, k;
  for (k in _cacheDays) {
    if (!_cacheDays.hasOwnProperty(k) || k.slice(0, 4) !== year) continue;
    var m = k.slice(0, 7);
    if (!months[m]) months[m] = { bytes: 0, msgs: 0, days: 0 };
    months[m].bytes += _cacheDays[k].bytes || 0;
    months[m].msgs += _cacheDays[k].n || 0;
    months[m].days++;
  }
  var keys = Object.keys(months).sort();
  if (!keys.length) { cacheMonthsList.appendChild(emptyEl(t("noData", lang))); return; }
  keys.forEach(function (mkey) {
    var v = months[mkey];
    cacheMonthsList.appendChild(makeCacheItem(
      mkey,
      fillTpl(t("statLine", lang), [fmtBytes(v.bytes), v.msgs, v.days]),
      fmtBytes(v.bytes),
      function () { _cacheMonth = mkey; renderDays(mkey); goPage("pageCacheDays"); }
    ));
  });
}
function renderDays(monthKey) {
  if (!cacheDaysList) return;
  cacheDaysTitle.textContent = monthKey;
  cacheDaysList.innerHTML = "";
  var keys = Object.keys(_cacheDays).filter(function (k) { return k.slice(0, 7) === monthKey; }).sort();
  if (!keys.length) { cacheDaysList.appendChild(emptyEl(t("noData", lang))); return; }
  keys.forEach(function (day) {
    var v = _cacheDays[day];
    cacheDaysList.appendChild(makeCacheItem(
      day,
      fillTpl(t("dayCount", lang), [v.n || 0]),
      fmtBytes(v.bytes || 0),
      function () { openCacheDay(day); }
    ));
  });
}

// ---- 日内容 ----
function ensureDaySearch() {
  if (_cacheSearchEl || !cacheDayMsgs) return;
  var inp = document.createElement("input");
  inp.type = "search";
  inp.className = "num-input";
  inp.style.cssText = "width:100%;text-align:left;margin:6px 0 0;";
  inp.placeholder = t("searchPh", lang);
  inp.addEventListener("input", applyDayFilter);
  cacheDayMsgs.parentNode.insertBefore(inp, cacheDayMsgs);
  _cacheSearchEl = inp;
}
function applyDayFilter() {
  var q = (_cacheSearchEl ? _cacheSearchEl.value : "").trim().toLowerCase();
  var rows = cacheDayMsgs.querySelectorAll(".cache-msg");
  for (var i = 0; i < rows.length; i++) {
    rows[i].style.display = (!q || rows[i].textContent.toLowerCase().indexOf(q) !== -1) ? "" : "none";
  }
}
var _cacheDayRequest = 0;
function renderCacheDay(date) {
  if (!cacheDayMsgs) return;
  var request = ++_cacheDayRequest;
  cacheDayTitle.textContent = date;
  ensureDaySearch();
  if (_cacheSearchEl) { _cacheSearchEl.value = ""; _cacheSearchEl.placeholder = t("searchPh", lang); }
  cacheDayMsgs.innerHTML = "";
  stGet([CACHE_DAY_PREFIX + date], function (d) {
    if (request !== _cacheDayRequest) return;
    var day = d[CACHE_DAY_PREFIX + date];
    var msgs = (day && day.msgs) ? day.msgs.slice() : [];
    if (!msgs.length) { cacheDayMsgs.appendChild(emptyEl(t("noData", lang))); return; }
    msgs.sort(function (a, b) { return a.t - b.t || (a.order || 0) - (b.order || 0); });   // 从早到晚
    _cacheDayRaw = msgs;
    msgs.forEach(function (m) {
      var p = TTChatRecord.read(m);
      var row = document.createElement("div");
      row.className = "cache-msg";
      var tEl = document.createElement("span");
      tEl.className = "ct"; tEl.textContent = fmtClock(m.t);
      var nEl = document.createElement("span");
      nEl.className = "cn"; nEl.textContent = p.sender ? p.sender + ":" : "";
      var xEl = document.createElement("span");
      xEl.textContent = p.text;
      row.appendChild(tEl); row.appendChild(nEl); row.appendChild(xEl);
      cacheDayMsgs.appendChild(row);
    });
  });
}
function openCacheDay(date) {
  _cacheDayDate = date;
  goPage("pageCacheDay");
}

// ---- 回收站 ----
function renderTrash() {
  if (!trashList) return;
  trashList.innerHTML = "";
  var keys = Object.keys(_trashDays).sort();
  if (!keys.length) { trashList.appendChild(emptyEl(t("trashEmpty", lang))); return; }
  keys.forEach(function (day) {
    var v = _trashDays[day];
    var row = document.createElement("div");
    row.className = "cache-item cache-item--static";
    var main = document.createElement("div");
    main.className = "cache-item-main";
    var t1 = document.createElement("div");
    t1.className = "cache-item-title"; t1.textContent = day;
    var t2 = document.createElement("div");
    t2.className = "cache-item-sub";
    t2.textContent = fillTpl(t("dayCount", lang), [v.n || 0]) + " · " + fmtBytes(v.bytes || 0);
    main.appendChild(t1); main.appendChild(t2);
    row.appendChild(main);
    row.appendChild(makeMiniBtn(t("restore", lang), false, function () {
      restoreDay(day, function () { loadCacheIndex(renderTrash); });
    }));
    row.appendChild(makeMiniBtn(t("purge", lang), true, function () {
      purgeDay(day, function () { loadCacheIndex(renderTrash); });
    }));
    trashList.appendChild(row);
  });
}

// ---- 移动 / 恢复 / 彻底删除 ----
function changeHistory(action, date, cb) {
  if (!chrome.runtime || typeof chrome.runtime.sendMessage !== "function") {
    if (cb) cb();
    return;
  }
  chrome.runtime.sendMessage({ channel: "tt-history", action: action, date: date }).then(function (reply) {
    if (!reply || !reply.ok) throw new Error(reply && reply.error || "Chat history request failed");
    if (cb) cb();
  }).catch(function (error) {
    console.warn("[TT]", error.message);
    showSaveFail();
  });
}
function moveDayToTrash(date, cb) { changeHistory("trash", date, cb); }
function restoreDay(date, cb) { changeHistory("restore", date, cb); }
function purgeDay(date, cb) { changeHistory("purge", date, cb); }
function emptyTrash(cb) { changeHistory("empty", null, cb); }
function clearAllCache(cb) { changeHistory("clear", null, cb); }
function autoClean(cb) {
  if (_cacheKeepDays > 0) changeHistory("clean", null, cb);
  else if (cb) cb();
}

// ---- 导出 / 打开文件夹 ----
function downloadText(name, text) {
  var mime = /\.json$/i.test(name) ? "application/json;charset=utf-8" : "text/plain;charset=utf-8";
  var blob = new Blob([text], { type: mime });
  var url = URL.createObjectURL(blob);
  try {
    if (chrome.downloads && chrome.downloads.download) {
      // saveAs 弹窗被取消 / 下载被拒时 Chrome 会写 runtime.lastError，
      // 不读它就在控制台刷 "Unchecked runtime.lastError"（用户实测）。
      chrome.downloads.download({ url: url, filename: name, saveAs: true }, function (id) {
        if (chrome.runtime.lastError) console.warn("[popup] 导出取消:", chrome.runtime.lastError.message);
        else if (!id) console.warn("[popup] 导出未开始");
      });
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      return;
    }
  } catch (e) {}
  var a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
}
function exportDays(dates, cb) {
  var keys = dates.map(function (d) { return CACHE_DAY_PREFIX + d; });
  var out = ["TankTrouble Better Chat — " + t("cache", lang), ""];
  if (!keys.length) { if (cb) cb(); return; }
  stGet(keys, function (data) {
    dates.sort().forEach(function (date) {
      var day = data[CACHE_DAY_PREFIX + date];
      if (!day || !day.msgs || !day.msgs.length) return;
      out.push("===== " + date + " =====");
      day.msgs.slice().sort(function (a, b) { return a.t - b.t || (a.order || 0) - (b.order || 0); }).forEach(function (m) {
        var p = TTChatRecord.read(m);
        out.push("[" + fmtStamp(m.t) + "] " + (p.sender ? p.sender + ": " : "") + p.text);
      });
      out.push("");
    });
    downloadText("tt-chat-cache-" + dates[0] + (dates.length > 1 ? "_" + dates[dates.length - 1] : "") + ".txt", out.join("\r\n"));
    if (cb) cb();
  });
}
function exportOneDay() {
  if (_cacheDayDate) exportDays([_cacheDayDate]);
}

// ---- 配置备份：导出 / 导入（只含设置项，不含 ttc:* 缓存数据） ----
// 与"聊天记录导出"分开：这里替换掉原来放在缓存页的 TXT 导出。
// 只接受白名单键，导入时逐项校验类型，避免把脏数据写进 storage 把 popup 打挂。
var BACKUP_KEYS = [
  "encodeEnabled", "decodeEnabled", "signatureEnabled", "format", "lang",
  "versionEnabled", "mirrorEnabled", "reverseChat", "copyDirLabel",
  "barAlways", "cacheEnabled", "cacheChunk", "cacheKeep", "chatFilters", "chatBubblePosition", "chatListOpen", "chatPanelSize", "chatStreamIdleHeight", "chatStreamIdleRefHeight", "uiTheme", "copyLastCount"
];

function numericConfig(value, ranges) {
  var result = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return result;
  Object.keys(ranges).forEach(function (key) {
    var n = value[key], range = ranges[key];
    if (Number.isInteger(n) && n >= range[0] && n <= range[1]) result[key] = n;
  });
  return result;
}

function importedChatSettings(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  var result = {};
  if (typeof value.system === "boolean") result.system = value.system;
  if (typeof value.stream === "boolean") result.stream = value.stream;
  if (typeof value.temporaryOnly === "boolean") result.temporaryOnly = value.temporaryOnly;
  if (typeof value.hideInput === "boolean") result.hideInput = value.hideInput;
  if (Array.isArray(value.players)) result.players = value.players
    .filter(function (name) { return typeof name === "string" && name.trim() && name.length <= 64; }).slice(0, 500);
  var stream = numericConfig(value.streamOptions, { minSeconds: [1, 60], maxSeconds: [1, 60], limit: [1, 12] });
  var appearance = numericConfig(value.appearance, { messageSize: [10, 24], inputSize: [11, 24], lineSpacing: [100, 180] });
  if (Object.keys(stream).length) result.streamOptions = stream;
  if (Object.keys(appearance).length) result.appearance = appearance;
  return Object.keys(result).length ? result : null;
}

function sanitizeBackupConfig(raw) {
  var out = {}, n = 0;
  if (!raw || typeof raw !== "object") return { out: out, count: 0 };
  BACKUP_KEYS.forEach(function (k) {
    if (!Object.prototype.hasOwnProperty.call(raw, k)) return;
    var v = raw[k], ok = false;
    if (k === "chatFilters") {
      v = importedChatSettings(v);
      ok = v !== null;
    } else if (k === "chatBubblePosition") {
      ok = !!v && Number.isFinite(v.x) && Number.isFinite(v.y) && v.x >= 0 && v.x <= 1 && v.y >= 0 && v.y <= 1;
      if (ok) v = { x: v.x, y: v.y };
    } else if (k === "chatPanelSize") {
      ok = !!v && Number.isFinite(v.width) && v.width > 0 && v.width <= 32768 &&
        Number.isFinite(v.height) && v.height > 0 && v.height <= 32768;
      if (ok) v = { width: v.width, height: v.height };
    } else if (k === "copyLastCount") {
      ok = Number.isInteger(v) && v >= 1 && v <= 500;
    } else if (k === "chatStreamIdleHeight" || k === "chatStreamIdleRefHeight") {
      ok = v === null || (Number.isInteger(v) && v >= 0 && v <= 32768);
    } else if (k === "chatListOpen") {
      ok = typeof v === "boolean";
    } else if (k === "uiTheme") {
      ok = v === "dark" || v === "light";
    } else if (typeof v === "boolean") ok = true;
    else if (typeof v === "number" && isFinite(v)) ok = true;
    else if (typeof v === "string") ok = true;
    if (ok) { out[k] = v; n++; }
  });
  return { out: out, count: n };
}

function exportConfig() {
  chrome.storage.local.get(BACKUP_KEYS, function (d) {
    if (chrome.runtime.lastError) { console.warn("[popup] 导出配置失败:", chrome.runtime.lastError.message); return; }
    var cfg = {};
    BACKUP_KEYS.forEach(function (k) { if (d[k] !== undefined) cfg[k] = d[k]; });
    var payload = {
      app: "TankTrouble Better Chat",
      kind: "config",
      schema: 1,
      exportedAt: new Date().toISOString(),
      config: cfg
    };
    var stamp = new Date().toISOString().slice(0, 10);
    downloadText("tt-better-chat-config-" + stamp + ".json", JSON.stringify(payload, null, 2));
    if (backupHint) backupHint.textContent = t("cfgExported", lang);
  });
}

function exportFullBackup() {
  chrome.storage.local.get(null, function (d) {
    if (chrome.runtime.lastError) { console.warn("[popup] 导出完整备份失败:", chrome.runtime.lastError.message); return; }
    d = d || {};
    var cfg = {};
    BACKUP_KEYS.forEach(function (k) { if (d[k] !== undefined) cfg[k] = d[k]; });
    var live = {}, trash = {}, palettes = {}, drafts = {}, totalMsgs = 0;
    Object.keys(d).forEach(function (k) {
      if (k.indexOf(CACHE_DAY_PREFIX) === 0 && d[k] && Array.isArray(d[k].msgs)) {
        var day = k.slice(CACHE_DAY_PREFIX.length);
        live[day] = d[k];
        totalMsgs += d[k].msgs.length;
      } else if (k.indexOf(TRASH_DAY_PREFIX) === 0 && d[k] && Array.isArray(d[k].msgs)) {
        trash[k.slice(TRASH_DAY_PREFIX.length)] = d[k];
      } else if (k.indexOf("ttc:player-colors:") === 0) {
        palettes[k] = d[k];
      } else if (k.indexOf("ttChatDraft:") === 0 && typeof d[k] === "string") {
        drafts[k] = d[k];
      }
    });
    var payload = {
      app: "TankTrouble Better Chat",
      kind: "full-backup",
      schema: 1,
      exportedAt: new Date().toISOString(),
      config: cfg,
      history: { live: live, trash: trash, palettes: palettes, drafts: drafts }
    };
    var stamp = new Date().toISOString().slice(0, 10);
    downloadText("tt-better-chat-full-backup-" + stamp + ".json", JSON.stringify(payload));
    if (backupHint) backupHint.textContent = t("fullExported", lang).replace("{0}", String(totalMsgs));
  });
}

function setBackupStatus(text, state) {
  if (!backupHint) return;
  backupHint.classList.remove("is-ok", "is-err");
  if (state === "ok") backupHint.classList.add("is-ok");
  else if (state === "err") backupHint.classList.add("is-err");
  backupHint.textContent = text;
  syncPagesHeight(true);
}

function importConfigFile(file) {
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function () {
    var bad = function (reason) {
      if (reason) console.warn("[popup] import failed:", reason);
      setBackupStatus(t("cfgImportBad", lang) + (reason ? " (" + reason + ")" : ""), "err");
    };
    var rawText = String(reader.result || "").replace(/^\uFEFF/, "").trim();
    var data;
    try { data = JSON.parse(rawText); } catch (e) { bad(e && e.message); return; }
    if (!data || typeof data !== "object") { bad("not object"); return; }
    var isFull = data.kind === "full-backup" || (!data.kind && data.history && typeof data.history === "object");
    if (isFull) {
      var historyObj = (data.history && typeof data.history === "object") ? data.history : {};
      var parsedFull = sanitizeBackupConfig(data.config || {});
      var applyHistory = function () {
        chrome.runtime.sendMessage({ channel: "tt-history", action: "importBackup", backup: historyObj }, function (reply) {
          if (chrome.runtime.lastError) { bad(chrome.runtime.lastError.message); return; }
          if (!reply || !reply.ok) { bad((reply && reply.error) || "Import failed"); return; }
          refreshFromStorage(function () {
            setBackupStatus(t("fullImportOk", lang), "ok");
          });
          loadCacheIndex();
        });
      };
      if (parsedFull.count) {
        chrome.storage.local.set(parsedFull.out, function () {
          if (chrome.runtime.lastError) { bad(chrome.runtime.lastError.message); return; }
          applyHistory();
        });
      } else applyHistory();
      return;
    }
    var isCfg = data.kind === "config" || (!data.kind && data.config && typeof data.config === "object");
    if (!isCfg || !data.config || typeof data.config !== "object") { bad("bad format"); return; }
    var parsed = sanitizeBackupConfig(data.config);
    if (!parsed.count) { bad("empty config"); return; }
    chrome.storage.local.set(parsed.out, function () {
      if (chrome.runtime.lastError) { bad(chrome.runtime.lastError.message); return; }
      refreshFromStorage(function () {
        setBackupStatus(t("cfgImportOk", lang), "ok");
      });
    });
  };
  reader.onerror = function () { setBackupStatus(t("cfgImportBad", lang), "err"); };
  reader.readAsText(file);
}
// 导入成功后把控件刷成新值（不重开 popup）：只同步控件 ↔ storage，不碰布局/版本检查。
function refreshFromStorage(doneCb) {
  chrome.storage.local.get(BACKUP_KEYS, function (d) {
    if (chrome.runtime.lastError) return;
    tglOn.checked = d.encodeEnabled === true;
    tglDec.checked = d.decodeEnabled !== false;
    tglSig.checked = d.signatureEnabled !== false;
    tglVer.checked = d.versionEnabled !== false;
    tglMir.checked = d.mirrorEnabled !== false;
    tglRev.checked = d.reverseChat === true;
    tglCdir.checked = d.copyDirLabel !== false;
    tglBar.checked = d.barAlways === true;
    cacheChunkInp.value = d.cacheChunk || 50;
    cacheKeepInp.value = d.cacheKeep || 0;
    _cacheKeepDays = d.cacheKeep || 0;
    applyCacheEnabled(d.cacheEnabled !== false, false);
    var fmt = d.format || "v2";
    fmtVal = fmt;
    setFmtText(fmt);
    lang = d.lang || "en";
    langVal = lang;
    applyUiTheme(d.uiTheme);
    setLangText(lang);
    localize(lang);
    try { layoutLang(); } catch (e) {}
    if (typeof doneCb === "function") doneCb();
    syncPagesHeight(true);
  });
}

// ---- 缓存开关 / 配置 ----
function showCacheWarn() {
  warnCacheBox.style.display = "flex";
  requestAnimationFrame(function () {
    warnCacheBox.style.maxHeight = "220px";
    warnCacheBox.style.opacity = "1";
    warnCacheBox.style.padding = "8px 10px";
    warnCacheBox.style.margin = "8px 0";
    schedulePagesHeight();
  });
}
function hideCacheWarn() {
  warnCacheBox.style.maxHeight = "0";
  warnCacheBox.style.opacity = "0";
  warnCacheBox.style.padding = "0 10px";
  warnCacheBox.style.margin = "0";
  setTimeout(function () {
    if (parseFloat(warnCacheBox.style.maxHeight) === 0) warnCacheBox.style.display = "none";
  }, 320);
  schedulePagesHeight();
}
function applyCacheEnabled(on, fromUser) {
  _cacheEnabled = !!on;
  tglCache.checked = _cacheEnabled;
  tglCache2.checked = _cacheEnabled;
  if (!_cacheEnabled) {
    if (fromUser && !_cacheWarnAcked) showCacheWarn();
  } else {
    hideCacheWarn();
    _cacheWarnAcked = false;
  }
}
function onToggleCache(e) {
  var on = this.checked;
  _cacheWarnAcked = false;
  applyCacheEnabled(on, true);
  save("cacheEnabled", on);
}
tglCache.addEventListener("change", onToggleCache);
tglCache2.addEventListener("change", onToggleCache);
cacheAckBtn.addEventListener("click", function () { _cacheWarnAcked = true; hideCacheWarn(); });

cacheChunkInp.addEventListener("change", function () {
  var v = parseInt(this.value, 10);
  if (isNaN(v) || v < 10) v = 10;
  if (v > 200) v = 200;
  this.value = v;
  save("cacheChunk", v);
});
cacheKeepInp.addEventListener("change", function () {
  var v = parseInt(this.value, 10);
  if (isNaN(v) || v < 0) v = 0;
  if (v > 3650) v = 3650;
  this.value = v;
  _cacheKeepDays = v;
  save("cacheKeep", v);
  loadCacheIndex(function () {
    autoClean(function () { loadCacheIndex(function () { renderCacheSummary(); }); });
  });
});

// ---- 按钮 ----
cacheMgrBtn.addEventListener("click", function () {
  loadCacheIndex(function () { renderYears(); goPage("pageCacheYears"); });
});
cacheTrashBtn.addEventListener("click", function () {
  loadCacheIndex(function () { renderTrash(); goPage("pageTrash"); });
});
if (themePills) themePills.addEventListener("click", function (e) {
  var btn = e.target && e.target.closest ? e.target.closest("[data-theme]") : null;
  if (!btn) return;
  var next = btn.getAttribute("data-theme") === "light" ? "light" : "dark";
  if (next === uiThemeVal) return;
  applyUiTheme(next);
  save("uiTheme", next);
});

// 配置备份页：macOS/Linux 扩展弹窗内打开系统文件选择框会导致弹窗失焦关闭；
// 且在独立 PWA 窗口里用 tabs.create 会把标签页开到后台浏览器窗口。
// 因此在弹窗模式下点击导入时，优先用 chrome.windows.create 打开置顶独立小窗（回退 window.open / tabs.create / 直接选文件），
// 窗口内选择文件或拖拽 .json 均稳定生效。
function triggerImportPicker(inputEl, mode) {
  if (IS_TAB_VIEW) {
    if (inputEl) inputEl.click();
    return;
  }
  var winUrl = chrome.runtime.getURL("popup.html?tab=backup&win=1" + (mode ? "&mode=" + encodeURIComponent(mode) : ""));
  var fallbackOpen = function () {
    try {
      var opened = window.open(winUrl, "ttBetterChatBackup", "popup=yes,width=360,height=470");
      if (opened) { window.close(); return; }
    } catch (e) {}
    if (chrome.tabs && typeof chrome.tabs.create === "function") {
      chrome.tabs.create({ url: chrome.runtime.getURL("popup.html?tab=backup" + (mode ? "&mode=" + encodeURIComponent(mode) : "")), active: true }, function (tab) {
        if (chrome.runtime.lastError || !tab) {
          if (inputEl) inputEl.click();
        } else {
          window.close();
        }
      });
      return;
    }
    if (inputEl) inputEl.click();
  };
  if (chrome.windows && typeof chrome.windows.create === "function") {
    try {
      chrome.windows.create({ url: winUrl, type: "popup", width: 360, height: 470, focused: true }, function (win) {
        if (chrome.runtime.lastError || !win) {
          fallbackOpen();
          return;
        }
        try { chrome.windows.update(win.id, { focused: true }); } catch (e) {}
        window.close();
      });
      return;
    } catch (e) {}
  }
  fallbackOpen();
}
if (cfgExportBtn) cfgExportBtn.addEventListener("click", exportConfig);
if (cfgImportBtn) cfgImportBtn.addEventListener("click", function () { triggerImportPicker(cfgFile, "cfg"); });
if (cfgFile) cfgFile.addEventListener("change", function () {
  var f = this.files && this.files[0];
  importConfigFile(f);
  this.value = "";   // 允许连续导入同一个文件
});
if (fullExportBtn) fullExportBtn.addEventListener("click", exportFullBackup);
if (fullImportBtn) fullImportBtn.addEventListener("click", function () { triggerImportPicker(fullFile, "full"); });
if (fullFile) fullFile.addEventListener("change", function () {
  var f = this.files && this.files[0];
  importConfigFile(f);
  this.value = "";
});
window.addEventListener("dragover", function (e) { e.preventDefault(); });
window.addEventListener("drop", function (e) { e.preventDefault(); });
if (backupDrop) {
  backupDrop.addEventListener("click", function () { triggerImportPicker(fullFile, "full"); });
  backupDrop.addEventListener("dragover", function (e) {
    e.preventDefault();
    backupDrop.classList.add("dragover");
  });
  backupDrop.addEventListener("dragleave", function () {
    backupDrop.classList.remove("dragover");
  });
  backupDrop.addEventListener("drop", function (e) {
    e.preventDefault();
    backupDrop.classList.remove("dragover");
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) importConfigFile(f);
  });
}
trashClearBtn.addEventListener("click", function () {
  emptyTrash(function () { loadCacheIndex(function () { renderTrash(); }); });
});
cacheDayTrashBtn.addEventListener("click", function () {
  if (!_cacheDayDate) return;
  var dayDate = _cacheDayDate;
  moveDayToTrash(dayDate, function () {
    loadCacheIndex(function () {
      _cacheMonth = dayDate.slice(0, 7);
      renderDays(_cacheMonth);
      goBack();   // 回到日列表（栈顶就是 pageCacheDays）
    });
  });
});
cacheDayExportBtn.addEventListener("click", exportOneDay);

// 清空全部缓存：两次点击确认（popup 里不能用 confirm，原生对话框会关闭窗口）
cacheClearAllBtn.addEventListener("click", function () {
  var self = this;
  if (!_cacheClearArmed) {
    _cacheClearArmed = true;
    self.textContent = t("confirmClear", lang);
    clearTimeout(_cacheClearTimer);
    _cacheClearTimer = setTimeout(function () {
      _cacheClearArmed = false;
      self.textContent = t("clearAll", lang);
    }, 4000);
    return;
  }
  _cacheClearArmed = false;
  clearTimeout(_cacheClearTimer);
  self.textContent = t("clearAll", lang);
  loadCacheIndex(function () {
    clearAllCache(function () { loadCacheIndex(renderCacheSummary); });
  });
});

// ---- 页面切换时刷新内容 ----
function onPageShown(idx) {
  var id = PAGE_IDS[idx];
  // 返回 true = 目标页内容要异步填充（storage），此刻测到的高度是"空页高度"，
  // goPage 不能拿它落地，否则盒子先缩/长到空页高度，数据回来再弹回真实高度。
  if (id === "pageCache") {
    loadCacheIndex(function () {
      renderCacheSummary();
      syncPagesHeight(true);
      autoClean(function () {
        loadCacheIndex(function () { renderCacheSummary(); syncPagesHeight(true); });
      });
    });
    return true;
  } else if (id === "pageCacheYears") {
    loadCacheIndex(function () { renderYears(); syncPagesHeight(true); });
    return true;
  } else if (id === "pageCacheMonths") {
    loadCacheIndex(function () { renderMonths(_cacheYear); syncPagesHeight(true); });
    return true;
  } else if (id === "pageCacheDays") {
    loadCacheIndex(function () { renderDays(_cacheMonth); syncPagesHeight(true); });
    return true;
  } else if (id === "pageCacheDay") {
    if (_cacheDayDate) { renderCacheDay(_cacheDayDate); return false; }
    return true;
  } else if (id === "pageTrash") {
    loadCacheIndex(function () { renderTrash(); syncPagesHeight(true); });
    return true;
  } else if (id === "pageBackup") {
    // 每次进来把提示还原成常规说明（上一次导入/导出的结果文案不残留）
    if (backupHint) {
      backupHint.classList.remove("is-ok", "is-err");
      backupHint.textContent = (IS_TAB_VIEW && URL_PARAMS.get("tab") === "backup") ? t("backupWinHint", lang) : t("backupHint", lang);
    }
    return false;
  }
  return false;
}

function setVer(cls, msg) {
  verDot.className = "ver-dot-inline " + (cls || "");
  verLabel.replaceChildren(verDot, document.createTextNode(" " + msg));
}

function checkVersion() {
  setVer("", "v" + LOCAL_VER + " — " + t("stable", lang));
  try {
    fetch(MANIFEST_URL + "?t=" + Date.now())
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then(function (data) {
        var remote = data.version;
        if (typeof remote !== "string" || !/^\d+(?:\.\d+){0,3}$/.test(remote)) throw new Error("Invalid version");
        var localParts = LOCAL_VER.split(".").map(Number);
        var remoteParts = remote.split(".").map(Number);
        var difference = 0, position = 0;
        for (; position < 4; position++) {
          difference = (remoteParts[position] || 0) - (localParts[position] || 0);
          if (difference) break;
        }
        if (difference > 0) {
          setVer(position === 0 ? "major" : "minor", t(position === 0 ? "verMaj" : "verMin", lang).replace("{0}", remote));
        } else {
          setVer("ok", t("verOK", lang).replace("{0}", LOCAL_VER));
        }
      })
      .catch(function () {
        setVer("", t("verErr", lang));
      });
  } catch (e) {
    setVer("", t("verErr", lang));
  }
}
