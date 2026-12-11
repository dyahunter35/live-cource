<dialog id="onlineRoom" class="bt-dialog" aria-labelledby="onlineTitle"><div class="bt-card online-card">
<h2 id="onlineTitle" tabindex="-1"></h2><p id="onlineInfo" role="status"></p>
<label id="onlineNameInput"><span id="onlineNameLabel"></span><input id="onlineName" dir="auto" maxlength="24" autocomplete="off"></label>
<label id="onlinePassInput" hidden><span id="onlinePassLabel"></span><input id="onlinePass" type="password" dir="ltr" maxlength="40" autocomplete="off" spellcheck="false"></label>
<button id="onlineHost" type="button" class="cta"></button>
<label id="onlineCodeInput"><span id="onlineCodeLabel"></span><input id="onlineCode" dir="ltr" maxlength="26" spellcheck="false" autocomplete="off" autocapitalize="characters"></label>
<button id="onlineJoin" type="button" class="secondary"></button>
<input id="onlineInviteCode" aria-labelledby="onlineCodeLabel" readonly dir="ltr" hidden>
<label id="onlineGameRow" hidden><span id="onlineGameLabel"></span><select id="onlineGame"></select></label>
<label id="onlineSizeRow" hidden><span id="onlineSizeLabel"></span><select id="onlineSize" dir="ltr"></select></label>
<div id="onlinePeers" class="room-choices" hidden></div><button id="onlineStart" type="button" class="cta" hidden></button><button id="onlineLeave" type="button" class="secondary" hidden></button><button id="onlineClose" type="button" class="home"></button>
</div></dialog>
<dialog id="onlineGroupInvite" class="bt-dialog" aria-labelledby="onlineGroupInviteTitle"><div class="bt-card"><h2 id="onlineGroupInviteTitle" tabindex="-1"></h2><p><bdi id="onlineGroupInviteFrom"></bdi> · <strong id="onlineGroupInviteGame"></strong></p>
<label for="onlineGroupInviteName" data-t="btAlias"></label><input id="onlineGroupInviteName" maxlength="24" dir="auto" autocomplete="off"><div class="bt-buttons"><button id="onlineGroupAccept" type="button" class="cta" data-t="btAccept"></button><button id="onlineGroupDecline" type="button" class="secondary" data-t="btDecline"></button></div></div></dialog>
