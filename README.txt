Bmob Phase 0 最小静态连通性测试壳

状态：仅准备本地代码，尚未上线。此项编写未执行真实网络测试、未发布GitHub Pages。
目录：index.html、probe.css、probe.js。纯静态零依赖，通用技术探针，不含赛事业务规则或教师数据。

运行方式
由root在确认的本地HTTP服务或GitHub Pages测试地址打开本目录。
不建议用file://作为访问结论；它的来源策略与Pages不同。
页面加载不会调用Bmob。只有人工填写独立测试应用凭据并点击测试按钮才发请求。

按钮
1. 服务器时间：GET https://api.codenow.cn/1/timestamp；核查HTTP及有效时间戳。
2. 合成均分81：POST https://api.codenow.cn/1/functions/phase0_calculate；
   3名合成评委80/81/82分，断言exact=24300/300、有效3份、没有剔除记录、trustedOfficialResult=false。
3. 8路并发纯计算：同时发起8个上述计算fetch，每个独立请求头，分别显示HTTP/耗时/断言。
4. 清空输入与结果：清空当前DOM中的凭据及历史结果。

输入与输出
Application ID和REST API Key均为type=password、autocomplete=off；输入无name属性。
form submit事件preventDefault；CSP form-action 'none'再阻止表单导航。
不使用localStorage、sessionStorage、IndexedDB、cookies、console或URL传参保存/输出凭据。
凭据只在当前输入框及请求闭包中短暂保留；页面无法保证浏览器扩展/密码管理器不介入。
fetch固定目标Bmob、redirect='error'、credentials='omit'、cache='no-store'、referrerPolicy='no-referrer'。
请求超时10秒，不重试；运行中禁用输入及按钮，防止误触重复并发。
只显示HTTP、耗时和断言结果；捕获异常只显示error.name，不回显消息、响应原文、请求头或凭据。
fetch TypeError不会直接判定为CORS错误，需另行核查网络、TLS、CSP、服务端或浏览器策略。

CSP
default-src 'none'；script/style仅self；connect-src仅https://api.codenow.cn；
图片/字体/object禁用；base-uri/form-action禁用。没有第三方资源、追踪或统计。
所有请求只发往Bmob；浏览器访问HTML/CSS/JS仍由所选静态托管来源提供。

验证边界
此壳只能测试当前设备/网络下浏览器到Bmob的时间和纯计算链路。
8路并发fetch不能证明8评委正式提交存储、唯一约束、抽签事务或用户权限通过。
不含服务器管理凭据、Master Key、真实AppID/REST Key、真实用户/教师个人信息。
正式云函数实现仍须服务器鉴权、权限隔离、锁定规则加载和数据库原子性验证。
